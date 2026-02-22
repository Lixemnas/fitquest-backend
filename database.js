const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'fitquest.db'));

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hero_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      age INTEGER,
      gender TEXT,
      height REAL,
      start_weight REAL,
      goal_weight REAL,
      current_weight REAL,
      daily_calories INTEGER DEFAULT 1800,
      daily_steps INTEGER DEFAULT 8000,
      activity_level TEXT DEFAULT 'beginner',
      sessions_per_week INTEGER DEFAULT 3,
      allergies TEXT DEFAULT '[]',
      sports TEXT DEFAULT '[]',
      avatar_emoji TEXT DEFAULT '🧙',
      level INTEGER DEFAULT 1,
      total_xp INTEGER DEFAULT 0,
      strength INTEGER DEFAULT 10,
      endurance INTEGER DEFAULT 10,
      agility INTEGER DEFAULT 10,
      vitality INTEGER DEFAULT 10,
      flexibility INTEGER DEFAULT 10,
      speed INTEGER DEFAULT 10,
      streak_days INTEGER DEFAULT 0,
      last_active TEXT,
      goals_last_updated TEXT,
      meal_prep_mode INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS measurements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT DEFAULT (date('now')),
      weight REAL,
      chest REAL,
      waist REAL,
      hips REAL,
      thigh REAL,
      arm REAL,
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      duration_min INTEGER,
      xp_reward INTEGER,
      difficulty INTEGER DEFAULT 1,
      exercises TEXT DEFAULT '[]',
      required_level INTEGER DEFAULT 1,
      boss_unlock INTEGER DEFAULT 0,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS completed_workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      workout_id INTEGER NOT NULL,
      completed_at TEXT DEFAULT (datetime('now')),
      xp_earned INTEGER,
      duration_actual INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (workout_id) REFERENCES workouts(id)
    );

    CREATE TABLE IF NOT EXISTS daily_quests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      quest_date TEXT DEFAULT (date('now')),
      steps_goal INTEGER,
      steps_done INTEGER DEFAULT 0,
      calories_goal INTEGER,
      calories_logged INTEGER DEFAULT 0,
      workout_done INTEGER DEFAULT 0,
      water_glasses INTEGER DEFAULT 0,
      water_goal INTEGER DEFAULT 8,
      xp_earned INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS bosses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      subtitle TEXT,
      emoji TEXT DEFAULT '🐉',
      level INTEGER NOT NULL,
      attack INTEGER NOT NULL,
      defense INTEGER NOT NULL,
      max_hp INTEGER NOT NULL,
      current_hp INTEGER NOT NULL,
      week_number INTEGER,
      xp_reward INTEGER,
      workout_reward TEXT,
      village_reward TEXT,
      is_active INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS boss_fights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      boss_id INTEGER NOT NULL,
      fight_date TEXT DEFAULT (datetime('now')),
      fight_type TEXT NOT NULL,
      result TEXT NOT NULL,
      xp_earned INTEGER DEFAULT 0,
      win_probability REAL,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (boss_id) REFERENCES bosses(id)
    );

    CREATE TABLE IF NOT EXISTS nutrition_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      log_date TEXT DEFAULT (date('now')),
      meal_type TEXT,
      food_name TEXT,
      calories INTEGER,
      protein REAL,
      carbs REAL,
      fat REAL,
      calcium REAL DEFAULT 0,
      iron REAL DEFAULT 0,
      vit_b12 REAL DEFAULT 0,
      vit_c REAL DEFAULT 0,
      magnesium REAL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS village (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      tavern_level INTEGER DEFAULT 1,
      forge_level INTEGER DEFAULT 1,
      castle_level INTEGER DEFAULT 1,
      healer_level INTEGER DEFAULT 1,
      total_buildings INTEGER DEFAULT 4,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Seed default workouts
  const workoutCount = db.prepare('SELECT COUNT(*) as c FROM workouts').get();
  if (workoutCount.c === 0) {
    const insertWorkout = db.prepare(`
      INSERT INTO workouts (name, category, duration_min, xp_reward, difficulty, exercises, required_level, boss_unlock, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const workouts = [
      ["Dragon's Run — 5km", "cardio", 30, 120, 2, JSON.stringify([
        {name:"Warm-up walk",sets:1,reps:"5 min"},
        {name:"Run 5km",sets:1,reps:"25 min"},
      ]), 1, 0, "A steady run to build your cardio base"],
      ["Knight's HIIT Circuit", "hiit", 20, 150, 3, JSON.stringify([
        {name:"Jumping Jacks",sets:3,reps:"30s"},
        {name:"Burpees",sets:3,reps:"10"},
        {name:"High Knees",sets:3,reps:"30s"},
        {name:"Mountain Climbers",sets:3,reps:"30s"},
      ]), 1, 0, "Intense circuit to burn maximum calories"],
      ["Blacksmith's Lifts", "strength", 45, 180, 3, JSON.stringify([
        {name:"Squats",sets:4,reps:"12"},
        {name:"Push-ups",sets:4,reps:"15"},
        {name:"Lunges",sets:3,reps:"12 each"},
        {name:"Plank",sets:3,reps:"45s"},
      ]), 1, 0, "Full body strength training"],
      ["Roller Scout Mission", "sport", 60, 200, 2, JSON.stringify([
        {name:"Roller skating",sets:1,reps:"60 min"},
      ]), 1, 0, "Hit the road on your skates"],
      ["Druid's Yoga Flow", "yoga", 35, 100, 1, JSON.stringify([
        {name:"Sun salutation",sets:3,reps:"5 min"},
        {name:"Warrior poses",sets:2,reps:"10 min"},
        {name:"Cool down stretch",sets:1,reps:"10 min"},
      ]), 1, 0, "Flexibility and mindfulness"],
      ["Football Battle", "sport", 60, 220, 2, JSON.stringify([
        {name:"Football match / training",sets:1,reps:"60 min"},
      ]), 1, 0, "Play the beautiful game"],
      ["Boss Battle Workout — Dragon Slayer", "hiit", 30, 500, 5, JSON.stringify([
        {name:"Jump Squats — Dragon Stomp",sets:3,reps:"15"},
        {name:"Push-ups — Shield Bash",sets:3,reps:"12"},
        {name:"Burpees — Dragon Slayer",sets:3,reps:"10"},
        {name:"Mountain Climbers — Chase",sets:3,reps:"30s"},
        {name:"Plank Hold — Final Stand",sets:1,reps:"60s"},
      ]), 10, 1, "The ultimate boss fight workout"],
      ["Phoenix HIIT — Tier 2", "hiit", 35, 400, 4, JSON.stringify([
        {name:"Box Jumps",sets:4,reps:"10"},
        {name:"Kettlebell Swings",sets:4,reps:"15"},
        {name:"Battle Ropes",sets:3,reps:"30s"},
        {name:"Sprint Intervals",sets:5,reps:"20s"},
      ]), 10, 1, "High-intensity tier 2 training"],
    ];
    workouts.forEach(w => insertWorkout.run(...w));
  }

  // Seed default boss
  const bossCount = db.prepare('SELECT COUNT(*) as c FROM bosses').get();
  if (bossCount.c === 0) {
    db.prepare(`
      INSERT INTO bosses (name, subtitle, emoji, level, attack, defense, max_hp, current_hp, week_number, xp_reward, workout_reward, village_reward, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run('IGNARAX', 'The Sloth Dragon', '🐉', 15, 120, 80, 100000, 64000, 3, 1000, 'Dragon Slayer Training', 'Castle Upgrade', 1);
  }

  console.log('✅ Database initialized');
}

module.exports = { db, initDB };
