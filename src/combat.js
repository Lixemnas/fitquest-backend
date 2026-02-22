/**
 * FitQuest — Combat Algorithm
 * 
 * FORMULA:
 * playerPower = (STR * 1.2 + DEF * 0.8) * levelMult * streakBonus
 * bossPower   = (ATK * 1.2 + DEF * 0.8) * bossLevelMult
 * winChance   = clamp(playerPower / (playerPower + bossPower), 0.05, 0.95)
 */

function calcStats(profile) {
  const level = profile.level || 1;
  const streak = profile.streak_days || 0;
  const bossWins = profile.boss_fights_won || 0;

  const str = Math.min(100, 20 + level * 4 + bossWins * 3);
  const def = Math.min(100, 15 + level * 3 + bossWins * 2);
  const agi = Math.min(100, 10 + level * 3 + streak * 0.5);
  const vit = Math.min(100, 10 + level * 2 + bossWins * 2);

  return { str: Math.round(str), def: Math.round(def), agi: Math.round(agi), vit: Math.round(vit), level, streak };
}

function calcWinProbability(profile, boss) {
  const stats = calcStats(profile);
  const levelMult = 1 + stats.level * 0.08;
  const streakBonus = 1 + Math.min(stats.streak, 30) * 0.012;

  const playerPower = (stats.str * 1.2 + stats.def * 0.8) * levelMult * streakBonus;
  const bossLevelMult = 1 + boss.level * 0.1;
  const bossPower = (boss.attack * 1.2 + boss.defense * 0.8) * bossLevelMult;

  const raw = playerPower / (playerPower + bossPower);
  const winChance = Math.max(0.05, Math.min(0.95, raw));

  return {
    winChance: Math.round(winChance * 100),
    playerPower: Math.round(playerPower),
    bossPower: Math.round(bossPower),
    stats,
    streakBonus: Math.round((streakBonus - 1) * 100),
  };
}

function rollAutoFight(profile, boss) {
  const { winChance, playerPower, bossPower, stats, streakBonus } = calcWinProbability(profile, boss);
  const roll = Math.random() * 100;
  const won = roll < winChance;

  let xpEarned = 0;
  let hpDamage = 0;

  if (won) {
    xpEarned = boss.reward_xp;
    hpDamage = boss.max_hp; // kill
  } else {
    // Partial damage based on player power vs boss
    const damagePct = Math.max(0.05, playerPower / (bossPower * 2));
    hpDamage = Math.round(boss.max_hp * damagePct);
    xpEarned = Math.round(boss.reward_xp * 0.15); // consolation XP
  }

  return { won, roll: Math.round(roll), winChance, xpEarned, hpDamage, playerPower, bossPower, stats, streakBonus };
}

function calcLevelFromXP(xp) {
  // Level thresholds: level = floor(sqrt(xp / 500)) + 1, capped at 100
  return Math.min(100, Math.floor(Math.sqrt(xp / 500)) + 1);
}

function xpForNextLevel(level) {
  return Math.pow(level, 2) * 500;
}

module.exports = { calcStats, calcWinProbability, rollAutoFight, calcLevelFromXP, xpForNextLevel };
