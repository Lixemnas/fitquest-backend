const express = require('express');
const router = express.Router();
const { db } = require('../database');
const auth = require('../middleware/auth');

// Get all workouts (locked/unlocked based on user level and boss status)
router.get('/', auth, (req, res) => {
  const user = db.prepare('SELECT level FROM users WHERE id = ?').get(req.userId);
  const workouts = db.prepare('SELECT * FROM workouts').all();
  const result = workouts.map(w => ({
    ...w,
    exercises: JSON.parse(w.exercises || '[]'),
    unlocked: user.level >= w.required_level && !w.boss_unlock,
    boss_locked: w.boss_unlock === 1,
  }));
  res.json(result);
});

// Complete a workout
router.post('/complete', auth, (req, res) => {
  try {
    const { workout_id, duration_actual } = req.body;
    const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(workout_id);
    if (!workout) return res.status(404).json({ error: 'Workout not found' });

    const user = db.prepare('SELECT level FROM users WHERE id = ?').get(req.userId);
    if (user.level < workout.required_level) return res.status(403).json({ error: 'Level too low' });

    const xp = workout.xp_reward;
    db.prepare('INSERT INTO completed_workouts (user_id, workout_id, xp_earned, duration_actual) VALUES (?, ?, ?, ?)').run(req.userId, workout_id, xp, duration_actual || workout.duration_min);
    
    // Add XP and update stats based on category
    db.prepare('UPDATE users SET total_xp = total_xp + ? WHERE id = ?').run(xp, req.userId);
    
    // Update relevant stat based on category
    const statMap = { cardio: 'endurance', strength: 'strength', hiit: 'agility', yoga: 'flexibility', sport: 'speed' };
    const stat = statMap[workout.category] || 'endurance';
    db.prepare(`UPDATE users SET ${stat} = MIN(100, ${stat} + 2) WHERE id = ?`).run(req.userId);
    
    updateLevel(req.userId);
    
    // Update daily quest
    db.prepare(`UPDATE daily_quests SET workout_done = 1, xp_earned = xp_earned + ? WHERE user_id = ? AND quest_date = date('now')`).run(xp, req.userId);

    // Boss damage if active
    const boss = db.prepare('SELECT * FROM bosses WHERE is_active = 1').get();
    let bossDamage = 0;
    if (boss) {
      bossDamage = Math.floor(xp * 0.5);
      const newHp = Math.max(0, boss.current_hp - bossDamage);
      db.prepare('UPDATE bosses SET current_hp = ? WHERE id = ?').run(newHp, boss.id);
      if (newHp === 0) db.prepare('UPDATE bosses SET is_active = 0 WHERE id = ?').run(boss.id);
    }

    const updatedUser = db.prepare('SELECT level, total_xp, strength, endurance, agility, vitality, flexibility, speed FROM users WHERE id = ?').get(req.userId);
    res.json({ success: true, xp_earned: xp, boss_damage: bossDamage, user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user workout history
router.get('/history', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT cw.*, w.name, w.category, w.xp_reward
    FROM completed_workouts cw
    JOIN workouts w ON cw.workout_id = w.id
    WHERE cw.user_id = ?
    ORDER BY cw.completed_at DESC
    LIMIT 30
  `).all(req.userId);
  res.json(rows);
});

function updateLevel(userId) {
  const user = db.prepare('SELECT total_xp FROM users WHERE id = ?').get(userId);
  const level = Math.floor(Math.sqrt(user.total_xp / 100)) + 1;
  db.prepare('UPDATE users SET level = ? WHERE id = ?').run(level, userId);
}

module.exports = router;
