const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database');

// Register
router.post('/register', (req, res) => {
  try {
    const { hero_name, email, password, age, gender, height, start_weight, goal_weight, daily_calories, daily_steps, allergies, sports, activity_level, sessions_per_week } = req.body;
    if (!hero_name || !email || !password) return res.status(400).json({ error: 'Missing required fields' });
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });
    const hashed = bcrypt.hashSync(password, 10);
    const avatarOptions = ['🧙', '⚔️', '🧝', '🛡️', '🏹', '🧜'];
    const avatar = avatarOptions[Math.floor(Math.random() * avatarOptions.length)];
    const result = db.prepare(`
      INSERT INTO users (hero_name, email, password, age, gender, height, start_weight, goal_weight, current_weight, daily_calories, daily_steps, allergies, sports, avatar_emoji, activity_level, sessions_per_week, last_active, goals_last_updated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(hero_name, email, hashed, age, gender, height, start_weight, goal_weight, start_weight, daily_calories || 1800, daily_steps || 8000, JSON.stringify(allergies || []), JSON.stringify(sports || []), avatar, activity_level || 'beginner', sessions_per_week || 3);
    
    // Create village for user
    db.prepare('INSERT INTO village (user_id) VALUES (?)').run(result.lastInsertRowid);
    // Create today's quest
    db.prepare(`INSERT INTO daily_quests (user_id, steps_goal, calories_goal) VALUES (?, ?, ?)`).run(result.lastInsertRowid, daily_steps || 8000, daily_calories || 1800);
    
    const token = jwt.sign({ userId: result.lastInsertRowid }, process.env.JWT_SECRET, { expiresIn: '30d' });
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Wrong password' });
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function sanitizeUser(u) {
  const { password, ...safe } = u;
  safe.allergies = JSON.parse(safe.allergies || '[]');
  safe.sports = JSON.parse(safe.sports || '[]');
  return safe;
}

module.exports = router;
