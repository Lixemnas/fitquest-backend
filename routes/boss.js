const express = require('express');
const router = express.Router();
const { db } = require('../database');
const auth = require('../middleware/auth');

// Get active boss
router.get('/active', auth, (req, res) => {
  const boss = db.prepare('SELECT * FROM bosses WHERE is_active = 1').get();
  if (!boss) return res.json({ boss: null });
  res.json({ boss });
});

// Boss fight — Full workout (guarantees win)
router.post('/fight/workout', auth, (req, res) => {
  try {
    const boss = db.prepare('SELECT * FROM bosses WHERE is_active = 1').get();
    if (!boss) return res.status(404).json({ error: 'No active boss' });

    const xp = boss.xp_reward;
    // Kill boss
    db.prepare('UPDATE bosses SET current_hp = 0, is_active = 0 WHERE id = ?').run(boss.id);
    db.prepare('INSERT INTO boss_fights (user_id, boss_id, fight_type, result, xp_earned, win_probability) VALUES (?, ?, ?, ?, ?, ?)').run(req.userId, boss.id, 'workout', 'win', xp, 1.0);
    db.prepare('UPDATE users SET total_xp = total_xp + ? WHERE id = ?').run(xp, req.userId);

    // Unlock boss workouts
    db.prepare('UPDATE workouts SET required_level = 1 WHERE boss_unlock = 1').run();

    // Upgrade village
    db.prepare('UPDATE village SET castle_level = castle_level + 1 WHERE user_id = ?').run(req.userId);

    updateLevel(req.userId);
    const user = db.prepare('SELECT level, total_xp FROM users WHERE id = ?').get(req.userId);
    res.json({ result: 'win', xp_earned: xp, rewards: ['Dragon Slayer Workout unlocked', 'Castle upgraded!'], user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Boss fight — Auto (algorithm-based)
router.post('/fight/auto', auth, (req, res) => {
  try {
    const boss = db.prepare('SELECT * FROM bosses WHERE is_active = 1').get();
    if (!boss) return res.status(404).json({ error: 'No active boss' });
    const user = db.prepare('SELECT level, strength, endurance, agility, vitality, streak_days, total_xp FROM users WHERE id = ?').get(req.userId);

    if (user.level < 10) return res.status(403).json({ error: 'You need at least Level 10 to use Auto-Fight', required_level: 10 });

    // === BATTLE ALGORITHM ===
    // Player power = (strength + endurance) / 2 + agility * 0.3
    const playerAttack = user.strength;
    const playerDefense = user.endurance;
    const playerPower = (playerAttack + playerDefense) / 2 + user.agility * 0.3;

    // Boss power
    const bossPower = (boss.attack + boss.defense) / 2;

    // Level advantage
    const levelDiff = user.level - boss.level;
    const levelBonus = levelDiff * 0.03; // 3% per level

    // Streak bonus (max 20%)
    const streakBonus = Math.min(user.streak_days * 0.01, 0.20);

    // Base win probability
    let winProb = (playerPower / (playerPower + bossPower)) + levelBonus + streakBonus;
    winProb = Math.max(0.05, Math.min(0.95, winProb)); // clamp 5%-95%

    const roll = Math.random();
    const won = roll < winProb;

    let xpEarned = 0;
    let result = 'loss';

    if (won) {
      xpEarned = Math.floor(boss.xp_reward * 0.5); // half XP for auto win
      db.prepare('UPDATE bosses SET current_hp = 0, is_active = 0 WHERE id = ?').run(boss.id);
      db.prepare('UPDATE workouts SET required_level = 1 WHERE boss_unlock = 1').run();
      db.prepare('UPDATE village SET castle_level = castle_level + 1 WHERE user_id = ?').run(req.userId);
      result = 'win';
    } else {
      // Village takes damage
      const tavernLvl = db.prepare('SELECT tavern_level FROM village WHERE user_id = ?').get(req.userId);
      if (tavernLvl && tavernLvl.tavern_level > 1) {
        db.prepare('UPDATE village SET tavern_level = tavern_level - 1 WHERE user_id = ?').run(req.userId);
      }
      xpEarned = 50; // consolation XP
    }

    db.prepare('INSERT INTO boss_fights (user_id, boss_id, fight_type, result, xp_earned, win_probability) VALUES (?, ?, ?, ?, ?, ?)').run(req.userId, boss.id, 'auto', result, xpEarned, winProb);
    db.prepare('UPDATE users SET total_xp = total_xp + ? WHERE id = ?').run(xpEarned, req.userId);
    updateLevel(req.userId);

    const updatedUser = db.prepare('SELECT level, total_xp FROM users WHERE id = ?').get(req.userId);
    res.json({
      result,
      win_probability: Math.round(winProb * 100),
      xp_earned: xpEarned,
      player_power: Math.round(playerPower),
      boss_power: Math.round(bossPower),
      streak_bonus: Math.round(streakBonus * 100),
      level_bonus: Math.round(levelBonus * 100),
      rewards: won ? ['Castle upgraded! +500 XP'] : ['Village took damage... train harder!'],
      user: updatedUser,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get boss fight history
router.get('/history', auth, (req, res) => {
  const rows = db.prepare(`SELECT bf.*, b.name, b.emoji FROM boss_fights bf JOIN bosses b ON bf.boss_id = b.id WHERE bf.user_id = ? ORDER BY bf.fight_date DESC LIMIT 10`).all(req.userId);
  res.json(rows);
});

function updateLevel(userId) {
  const user = db.prepare('SELECT total_xp FROM users WHERE id = ?').get(userId);
  const level = Math.floor(Math.sqrt(user.total_xp / 100)) + 1;
  db.prepare('UPDATE users SET level = ? WHERE id = ?').run(level, userId);
}

module.exports = router;
