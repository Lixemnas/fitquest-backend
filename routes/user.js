const express = require('express');
const router = express.Router();
const { db } = require('../database');
const auth = require('../middleware/auth');

function sanitizeUser(u) {
  if (!u) return null;
  const { password, ...safe } = u;
  safe.allergies = JSON.parse(safe.allergies || '[]');
  safe.sports = JSON.parse(safe.sports || '[]');
  return safe;
}

// Get profile
router.get('/profile', auth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(sanitizeUser(user));
});

// Update measurements (anytime)
router.post('/measurements', auth, (req, res) => {
  try {
    const { weight, chest, waist, hips, thigh, arm } = req.body;
    db.prepare(`INSERT INTO measurements (user_id, weight, chest, waist, hips, thigh, arm) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(req.userId, weight, chest, waist, hips, thigh, arm);
    if (weight) db.prepare('UPDATE users SET current_weight = ? WHERE id = ?').run(weight, req.userId);
    // Award XP for logging
    db.prepare('UPDATE users SET total_xp = total_xp + 20 WHERE id = ?').run(req.userId);
    updateLevel(req.userId);
    res.json({ success: true, xp_earned: 20 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get measurements history
router.get('/measurements', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM measurements WHERE user_id = ? ORDER BY date DESC LIMIT 20').all(req.userId);
  res.json(rows);
});

// Update goals (max once per week)
router.put('/goals', auth, (req, res) => {
  try {
    const user = db.prepare('SELECT goals_last_updated FROM users WHERE id = ?').get(req.userId);
    const lastUpdate = new Date(user.goals_last_updated);
    const now = new Date();
    const daysSince = (now - lastUpdate) / (1000 * 60 * 60 * 24);
    if (daysSince < 7) {
      const daysLeft = Math.ceil(7 - daysSince);
      return res.status(429).json({ error: `Goals can only be updated once per week. ${daysLeft} days remaining.`, days_left: daysLeft });
    }
    const { goal_weight, daily_calories, daily_steps, sessions_per_week } = req.body;
    db.prepare(`UPDATE users SET goal_weight=?, daily_calories=?, daily_steps=?, sessions_per_week=?, goals_last_updated=datetime('now') WHERE id=?`).run(goal_weight, daily_calories, daily_steps, sessions_per_week, req.userId);
    res.json({ success: true, message: 'Goals updated!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update general profile info
router.put('/profile', auth, (req, res) => {
  try {
    const { hero_name, allergies, sports, meal_prep_mode } = req.body;
    db.prepare('UPDATE users SET hero_name=?, allergies=?, sports=?, meal_prep_mode=? WHERE id=?')
      .run(hero_name, JSON.stringify(allergies), JSON.stringify(sports), meal_prep_mode ? 1 : 0, req.userId);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId);
    res.json(sanitizeUser(user));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get village
router.get('/village', auth, (req, res) => {
  const village = db.prepare('SELECT * FROM village WHERE user_id = ?').get(req.userId);
  res.json(village || {});
});

// Update streak + daily active
router.post('/ping', auth, (req, res) => {
  const user = db.prepare('SELECT last_active, streak_days FROM users WHERE id = ?').get(req.userId);
  const last = user.last_active ? new Date(user.last_active) : null;
  const now = new Date();
  let streak = user.streak_days;
  if (last) {
    const diff = (now - last) / (1000 * 60 * 60 * 24);
    if (diff >= 1 && diff < 2) streak += 1;
    else if (diff >= 2) streak = 1;
  }
  db.prepare("UPDATE users SET last_active = datetime('now'), streak_days = ? WHERE id = ?").run(streak, req.userId);
  res.json({ streak });
});

function updateLevel(userId) {
  const user = db.prepare('SELECT total_xp FROM users WHERE id = ?').get(userId);
  const level = Math.floor(Math.sqrt(user.total_xp / 100)) + 1;
  db.prepare('UPDATE users SET level = ? WHERE id = ?').run(level, userId);
}

module.exports = router;
