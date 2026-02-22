const express = require('express');
const router = express.Router();
const { db } = require('../database');
const auth = require('../middleware/auth');

// Get today's quests (create if doesn't exist)
router.get('/today', auth, (req, res) => {
  const user = db.prepare('SELECT daily_calories, daily_steps FROM users WHERE id = ?').get(req.userId);
  let quest = db.prepare(`SELECT * FROM daily_quests WHERE user_id = ? AND quest_date = date('now')`).get(req.userId);
  if (!quest) {
    db.prepare(`INSERT INTO daily_quests (user_id, steps_goal, calories_goal) VALUES (?, ?, ?)`).run(req.userId, user.daily_steps, user.daily_calories);
    quest = db.prepare(`SELECT * FROM daily_quests WHERE user_id = ? AND quest_date = date('now')`).get(req.userId);
  }
  res.json(quest);
});

// Update steps
router.post('/steps', auth, (req, res) => {
  const { steps } = req.body;
  const quest = db.prepare(`SELECT * FROM daily_quests WHERE user_id = ? AND quest_date = date('now')`).get(req.userId);
  if (!quest) return res.status(404).json({ error: 'No quest today' });
  db.prepare(`UPDATE daily_quests SET steps_done = ? WHERE user_id = ? AND quest_date = date('now')`).run(steps, req.userId);
  // XP if goal reached
  let xp = 0;
  if (steps >= quest.steps_goal && quest.steps_done < quest.steps_goal) {
    xp = 60;
    db.prepare('UPDATE users SET total_xp = total_xp + 60 WHERE id = ?').run(req.userId);
  }
  res.json({ steps_done: steps, xp_earned: xp });
});

module.exports = router;
