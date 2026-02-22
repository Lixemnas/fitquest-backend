const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../fitquest.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY,
      hero_name TEXT NOT NULL,
      age INTEGER,
      height_cm REAL,
      sex TEXT,
      start_weight REAL,
      goal_weight REAL,
      daily_calories INTEGER DEFAULT 1800,
      daily_steps INTEGER DEFAULT 8000,
      weekly_sessions INTEGER DEFAULT 3,
      fitness_level TEXT DEFAULT 'beginner',
      allergies TEXT DEFAULT '[]',
      sports TEXT DEFAULT '[]',
      avatar_class TEXT DEFAULT 'warrior',
      level INTEGER DEFAULT 1,
      xp INTEGER DEFAULT 0,
      streak_days INTEGER DEFAULT 0,
      last_active TEXT,
      boss_fights_won INTEGER DEFAULT 0,
      goals_last_updated TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS measurements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      weight REAL,
      chest_cm REAL,
      waist_cm REAL,
      hips_cm REAL,
      thigh_cm REAL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS daily_quests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      quest_type TEXT NOT NULL,
      quest_name TEXT NOT NULL,
      target_value REAL,
      current_value REAL DEFAULT 0,
      xp_reward INTEGER DEFAULT 100,
      completed INTEGER DEFAULT 0,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      workout_type TEXT NOT NULL,
      workout_name TEXT NOT NULL,
      duration_min INTEGER,
      xp_earned INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS bosses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      subtitle TEXT,
      emoji TEXT DEFAULT '🐉',
      level INTEGER NOT NULL,
      attack INTEGER NOT NULL,
      defense INTEGER NOT NULL,
      max_hp INTEGER NOT NULL,
      week_number INTEGER NOT NULL,
      year INTEGER NOT NULL,
      reward_xp INTEGER DEFAULT 1000,
      reward_workout TEXT,
      reward_village_upgrade TEXT
    );

    CREATE TABLE IF NOT EXISTS boss_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      boss_id TEXT NOT NULL,
      current_hp INTEGER NOT NULL,
      status TEXT DEFAULT 'active',
      fight_mode TEXT,
      fight_result TEXT,
      fight_date TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(boss_id) REFERENCES bosses(id)
    );

    CREATE TABLE IF NOT EXISTS nutrition_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      meal_type TEXT NOT NULL,
      food_name TEXT NOT NULL,
      calories REAL DEFAULT 0,
      protein_g REAL DEFAULT 0,
      carbs_g REAL DEFAULT 0,
      fat_g REAL DEFAULT 0,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS water_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      glasses_count INTEGER DEFAULT 0,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS village (
      user_id TEXT PRIMARY KEY,
      level INTEGER DEFAULT 1,
      castle_level INTEGER DEFAULT 1,
      tavern_level INTEGER DEFAULT 1,
      forge_level INTEGER DEFAULT 1,
      healer_level INTEGER DEFAULT 1,
      population INTEGER DEFAULT 10,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  // Seed bosses if empty
  const bossCount = db.prepare('SELECT COUNT(*) as c FROM bosses').get();
  if (bossCount.c === 0) {
    const insertBoss = db.prepare(`
      INSERT INTO bosses (id, name, subtitle, emoji, level, attack, defense, max_hp, week_number, year, reward_xp, reward_workout, reward_village_upgrade)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const bosses = [
      ['boss-w1-2026', 'IGNARAX', 'The Sloth Dragon', '🐉', 5, 60, 40, 50000, 1, 2026, 500, 'Dragon Run Tier 1', 'Tavern +1'],
      ['boss-w2-2026', 'MORTHOS', 'The Gluttony Golem', '🗿', 8, 80, 60, 70000, 2, 2026, 700, 'Golem Strength Tier 1', 'Forge +1'],
      ['boss-w3-2026', 'IGNARAX', 'The Sloth Dragon', '🐉', 15, 120, 80, 100000, 3, 2026, 1000, 'Dragon Slayer Training', 'Castle +1'],
      ['boss-w4-2026', 'LAZAROTH', 'The Shadow Wraith', '👻', 20, 150, 100, 130000, 4, 2026, 1500, 'Shadow HIIT Elite', 'Healer +1'],
      ['boss-w5-2026', 'BEHEMOX', 'The Titan of Sloth', '🦣', 25, 180, 130, 160000, 5, 2026, 2000, 'Titan Full Body', 'Village +1'],
    ];
    bosses.forEach(b => insertBoss.run(...b));
  }

  console.log('✅ Database initialized');
}

module.exports = { db, initDB };
