const express = require('express');
const router = express.Router();
const { db } = require('../database');
const auth = require('../middleware/auth');

// Menu database (GF/DF flagged)
const MEALS_DB = {
  breakfast: [
    { name: "GF Oat Porridge + Berries", emoji: "🥣", calories: 320, protein: 12, carbs: 55, fat: 8, calcium: 200, iron: 3, vit_b12: 0, vit_c: 15, magnesium: 60, gluten_free: true, lactose_free: true },
    { name: "Scrambled Eggs + Spinach", emoji: "🍳", calories: 280, protein: 22, carbs: 3, fat: 20, calcium: 100, iron: 3, vit_b12: 1.2, vit_c: 20, magnesium: 40, gluten_free: true, lactose_free: true },
    { name: "GF Toast + Avocado + Egg", emoji: "🥑", calories: 390, protein: 18, carbs: 35, fat: 22, calcium: 80, iron: 3, vit_b12: 0.6, vit_c: 12, magnesium: 45, gluten_free: true, lactose_free: true },
    { name: "Banana Smoothie + Almond Milk", emoji: "🥤", calories: 250, protein: 8, carbs: 42, fat: 6, calcium: 300, iron: 1, vit_b12: 1.0, vit_c: 10, magnesium: 50, gluten_free: true, lactose_free: true },
    { name: "Rice Cakes + Almond Butter", emoji: "🍙", calories: 300, protein: 10, carbs: 38, fat: 14, calcium: 80, iron: 2, vit_b12: 0, vit_c: 0, magnesium: 55, gluten_free: true, lactose_free: true },
  ],
  lunch: [
    { name: "Grilled Chicken + Quinoa Bowl", emoji: "🍗", calories: 480, protein: 48, carbs: 40, fat: 12, calcium: 60, iron: 4, vit_b12: 0.8, vit_c: 30, magnesium: 80, gluten_free: true, lactose_free: true },
    { name: "Salmon + Sweet Potato + Greens", emoji: "🐟", calories: 520, protein: 42, carbs: 45, fat: 16, calcium: 80, iron: 3, vit_b12: 4.0, vit_c: 25, magnesium: 90, gluten_free: true, lactose_free: true },
    { name: "Turkey + Rice + Stir-fry Veg", emoji: "🦃", calories: 460, protein: 44, carbs: 48, fat: 8, calcium: 60, iron: 3, vit_b12: 0.5, vit_c: 40, magnesium: 70, gluten_free: true, lactose_free: true },
    { name: "Chickpea Curry + Brown Rice", emoji: "🍛", calories: 420, protein: 18, carbs: 65, fat: 10, calcium: 100, iron: 6, vit_b12: 0, vit_c: 15, magnesium: 85, gluten_free: true, lactose_free: true },
    { name: "Tuna Salad + Corn Tortilla", emoji: "🌮", calories: 380, protein: 35, carbs: 35, fat: 10, calcium: 80, iron: 2, vit_b12: 2.5, vit_c: 20, magnesium: 60, gluten_free: true, lactose_free: true },
  ],
  snack: [
    { name: "Almond Butter + Apple", emoji: "🍎", calories: 180, protein: 5, carbs: 22, fat: 9, calcium: 60, iron: 1, vit_b12: 0, vit_c: 8, magnesium: 45, gluten_free: true, lactose_free: true },
    { name: "Mixed Nuts + Dried Fruit", emoji: "🥜", calories: 200, protein: 6, carbs: 20, fat: 12, calcium: 50, iron: 1.5, vit_b12: 0, vit_c: 0, magnesium: 50, gluten_free: true, lactose_free: true },
    { name: "Rice Crackers + Hummus", emoji: "🫘", calories: 160, protein: 5, carbs: 24, fat: 6, calcium: 40, iron: 2, vit_b12: 0, vit_c: 5, magnesium: 30, gluten_free: true, lactose_free: true },
    { name: "Banana + Peanut Butter", emoji: "🍌", calories: 210, protein: 7, carbs: 30, fat: 8, calcium: 20, iron: 1, vit_b12: 0, vit_c: 10, magnesium: 55, gluten_free: true, lactose_free: true },
  ],
  dinner: [
    { name: "Baked Salmon + Sweet Potato + Asparagus", emoji: "🐟", calories: 440, protein: 38, carbs: 38, fat: 14, calcium: 80, iron: 3, vit_b12: 4.0, vit_c: 20, magnesium: 90, gluten_free: true, lactose_free: true },
    { name: "Chicken Stir-fry + GF Noodles", emoji: "🍜", calories: 420, protein: 40, carbs: 42, fat: 10, calcium: 60, iron: 3, vit_b12: 0.5, vit_c: 35, magnesium: 65, gluten_free: true, lactose_free: true },
    { name: "Beef + Roasted Veg + Quinoa", emoji: "🥩", calories: 500, protein: 45, carbs: 38, fat: 16, calcium: 60, iron: 5, vit_b12: 2.0, vit_c: 25, magnesium: 80, gluten_free: true, lactose_free: true },
    { name: "Shrimp + Cauliflower Rice", emoji: "🦐", calories: 350, protein: 32, carbs: 20, fat: 12, calcium: 100, iron: 2, vit_b12: 1.5, vit_c: 50, magnesium: 60, gluten_free: true, lactose_free: true },
    { name: "Lentil Soup + GF Bread", emoji: "🍲", calories: 380, protein: 22, carbs: 55, fat: 6, calcium: 60, iron: 7, vit_b12: 0, vit_c: 15, magnesium: 75, gluten_free: true, lactose_free: true },
  ],
};

const BATCH_COOK_PLANS = [
  {
    day: "Sunday Cook",
    meals: [
      { name: "Meal Prep Chicken Bowls (4 portions)", emoji: "🍗", calories: 480, protein: 48, carbs: 40, fat: 12, portions: 4, prep_time: 45 },
      { name: "Overnight Oats Jars (4 jars)", emoji: "🥣", calories: 320, protein: 12, carbs: 55, fat: 8, portions: 4, prep_time: 15 },
      { name: "Roasted Veggie Trays", emoji: "🥦", calories: 120, protein: 4, carbs: 22, fat: 3, portions: 4, prep_time: 30 },
    ]
  }
];

// Get today's menu (personalized)
router.get('/menu/today', auth, (req, res) => {
  const user = db.prepare('SELECT daily_calories, allergies, meal_prep_mode FROM users WHERE id = ?').get(req.userId);
  const allergies = JSON.parse(user.allergies || '[]');
  const isGlutenFree = allergies.some(a => a.toLowerCase().includes('gluten'));
  const isLactoseFree = allergies.some(a => a.toLowerCase().includes('lactose'));
  const isNutFree = allergies.some(a => a.toLowerCase().includes('nut'));

  const filterMeal = (meals) => meals.filter(m => {
    if (isGlutenFree && !m.gluten_free) return false;
    if (isLactoseFree && !m.lactose_free) return false;
    return true;
  });

  // Deterministic daily selection based on day of year
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const pick = (arr, offset = 0) => filterMeal(arr)[(dayOfYear + offset) % filterMeal(arr).length];

  const menu = {
    breakfast: [pick(MEALS_DB.breakfast, 0), pick(MEALS_DB.breakfast, 3)],
    lunch: [pick(MEALS_DB.lunch, 1)],
    snack: [pick(MEALS_DB.snack, 2)],
    dinner: [pick(MEALS_DB.dinner, 0), pick(MEALS_DB.dinner, 2)],
  };

  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, calcium: 0, iron: 0, vit_b12: 0, vit_c: 0, magnesium: 0 };
  Object.values(menu).flat().forEach(m => {
    totals.calories += m.calories;
    totals.protein += m.protein;
    totals.carbs += m.carbs;
    totals.fat += m.fat;
    totals.calcium += m.calcium;
    totals.iron += m.iron;
    totals.vit_b12 += m.vit_b12;
    totals.vit_c += m.vit_c;
    totals.magnesium += m.magnesium;
  });

  // Get today's logged
  const logged = db.prepare(`SELECT SUM(calories) as cal, SUM(protein) as prot, SUM(carbs) as carbs, SUM(fat) as fat FROM nutrition_logs WHERE user_id = ? AND log_date = date('now')`).get(req.userId);
  const quest = db.prepare(`SELECT water_glasses, water_goal FROM daily_quests WHERE user_id = ? AND quest_date = date('now')`).get(req.userId);

  res.json({
    menu,
    totals,
    goals: { calories: user.daily_calories, protein: Math.round(user.daily_calories * 0.3 / 4), carbs: Math.round(user.daily_calories * 0.4 / 4), fat: Math.round(user.daily_calories * 0.3 / 9) },
    logged: logged || { cal: 0, prot: 0, carbs: 0, fat: 0 },
    water: quest || { water_glasses: 0, water_goal: 8 },
    meal_prep: user.meal_prep_mode === 1 ? BATCH_COOK_PLANS : null,
    allergies,
  });
});

// Log a meal
router.post('/log', auth, (req, res) => {
  try {
    const { meal_type, food_name, calories, protein, carbs, fat, calcium, iron, vit_b12, vit_c, magnesium } = req.body;
    db.prepare(`INSERT INTO nutrition_logs (user_id, meal_type, food_name, calories, protein, carbs, fat, calcium, iron, vit_b12, vit_c, magnesium) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.userId, meal_type, food_name, calories, protein, carbs, fat, calcium||0, iron||0, vit_b12||0, vit_c||0, magnesium||0);
    // Update daily quest calories
    db.prepare(`UPDATE daily_quests SET calories_logged = calories_logged + ? WHERE user_id = ? AND quest_date = date('now')`).run(calories, req.userId);
    // XP for logging meal
    db.prepare('UPDATE users SET total_xp = total_xp + 15 WHERE id = ?').run(req.userId);
    res.json({ success: true, xp_earned: 15 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Log water
router.post('/water', auth, (req, res) => {
  const quest = db.prepare(`SELECT * FROM daily_quests WHERE user_id = ? AND quest_date = date('now')`).get(req.userId);
  if (!quest) return res.status(404).json({ error: 'No quest for today' });
  const newGlasses = Math.min(quest.water_glasses + 1, quest.water_goal);
  db.prepare(`UPDATE daily_quests SET water_glasses = ? WHERE user_id = ? AND quest_date = date('now')`).run(newGlasses, req.userId);
  let xp = 0;
  if (newGlasses === quest.water_goal) {
    db.prepare('UPDATE users SET total_xp = total_xp + 40 WHERE id = ?').run(req.userId);
    xp = 40;
  }
  res.json({ water_glasses: newGlasses, water_goal: quest.water_goal, xp_earned: xp });
});

module.exports = router;
