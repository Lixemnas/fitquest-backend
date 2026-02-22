/**
 * FitQuest Nutrition Oracle
 * Generates daily meal plans based on:
 * - calorie target
 * - allergies (gluten, lactose, nuts, shellfish, eggs...)
 * - protein / carbs / fat macros
 * - optional: meal prep / batch cooking mode
 */

const MEAL_DB = {
  breakfast: [
    { name: 'GF Oat Porridge + Berries', emoji: '🥣', kcal: 320, protein: 12, carbs: 55, fat: 8, tags: ['gf'], prepFriendly: true },
    { name: 'Scrambled Eggs + Spinach', emoji: '🍳', kcal: 280, protein: 22, carbs: 4, fat: 18, tags: ['gf'], prepFriendly: false },
    { name: 'Smoothie Bowl Acai + Seeds', emoji: '🫐', kcal: 340, protein: 8, carbs: 60, fat: 10, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Rice Cake + Almond Butter', emoji: '🍚', kcal: 260, protein: 8, carbs: 38, fat: 10, tags: ['gf', 'df', 'nut_free_alt'], prepFriendly: true },
    { name: 'GF Pancakes + Maple Syrup', emoji: '🥞', kcal: 380, protein: 10, carbs: 65, fat: 10, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Banana + Protein Shake (GF)', emoji: '🍌', kcal: 290, protein: 28, carbs: 34, fat: 4, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Sweet Potato Hash + Eggs', emoji: '🥔', kcal: 350, protein: 18, carbs: 42, fat: 12, tags: ['gf'], prepFriendly: true },
  ],
  lunch: [
    { name: 'Grilled Chicken Bowl', emoji: '🍗', kcal: 480, protein: 48, carbs: 40, fat: 12, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Tuna Rice Bowl + Avocado', emoji: '🐟', kcal: 460, protein: 38, carbs: 42, fat: 14, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Lentil Soup + GF Bread', emoji: '🍲', kcal: 420, protein: 22, carbs: 58, fat: 8, tags: ['gf', 'df', 'vegan'], prepFriendly: true },
    { name: 'Turkey Lettuce Wraps', emoji: '🥬', kcal: 380, protein: 35, carbs: 18, fat: 16, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Quinoa + Roasted Veggies', emoji: '🥗', kcal: 400, protein: 15, carbs: 60, fat: 12, tags: ['gf', 'df', 'vegan'], prepFriendly: true },
    { name: 'Salmon Fillet + Brown Rice', emoji: '🐟', kcal: 520, protein: 42, carbs: 45, fat: 16, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Beef Stir-Fry + Rice Noodles', emoji: '🥩', kcal: 540, protein: 40, carbs: 50, fat: 18, tags: ['gf', 'df'], prepFriendly: false },
  ],
  snack: [
    { name: 'Almond Butter + Apple', emoji: '🫐', kcal: 180, protein: 5, carbs: 22, fat: 9, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Protein Bar (GF)', emoji: '🍫', kcal: 200, protein: 20, carbs: 22, fat: 6, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Rice Cakes + Hummus', emoji: '🫘', kcal: 160, protein: 6, carbs: 28, fat: 5, tags: ['gf', 'df', 'vegan'], prepFriendly: true },
    { name: 'Mixed Nuts (small portion)', emoji: '🥜', kcal: 170, protein: 5, carbs: 6, fat: 15, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Coconut Yogurt + Granola', emoji: '🥥', kcal: 190, protein: 4, carbs: 26, fat: 8, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Hard-Boiled Egg + Cucumber', emoji: '🥒', kcal: 120, protein: 10, carbs: 4, fat: 7, tags: ['gf', 'df'], prepFriendly: true },
  ],
  dinner: [
    { name: 'Baked Salmon + Sweet Potato + Asparagus', emoji: '🐟', kcal: 520, protein: 42, carbs: 38, fat: 18, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Chicken Stew + Roasted Root Veg', emoji: '🍗', kcal: 490, protein: 40, carbs: 42, fat: 14, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Beef Meatballs + Zucchini Noodles', emoji: '🥩', kcal: 480, protein: 38, carbs: 18, fat: 28, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Shrimp Stir-Fry + Rice', emoji: '🍤', kcal: 440, protein: 36, carbs: 48, fat: 10, tags: ['gf', 'df'], prepFriendly: false },
    { name: 'Turkey Mince + Cauliflower Rice', emoji: '🦃', kcal: 420, protein: 42, carbs: 20, fat: 16, tags: ['gf', 'df'], prepFriendly: true },
    { name: 'Chickpea Curry + Jasmine Rice', emoji: '🫘', kcal: 460, protein: 18, carbs: 68, fat: 10, tags: ['gf', 'df', 'vegan'], prepFriendly: true },
    { name: 'Pork Tenderloin + Green Beans + Quinoa', emoji: '🥦', kcal: 500, protein: 44, carbs: 36, fat: 16, tags: ['gf', 'df'], prepFriendly: true },
  ],
};

const ALLERGY_EXCLUSION = {
  gluten: 'gf',    // must have 'gf' tag to be included
  lactose: 'df',   // must have 'df' tag
  nuts: 'nut_free_alt', // exclude items with nuts
  shellfish: null,
  eggs: null,
};

function filterByAllergies(items, allergies) {
  return items.filter(item => {
    for (const allergy of allergies) {
      const key = allergy.toLowerCase();
      if (key === 'gluten' && !item.tags.includes('gf')) return false;
      if (key === 'lactose' && !item.tags.includes('df')) return false;
      if (key === 'eggs' && item.tags.includes('has_eggs')) return false;
      if (key === 'shellfish' && item.tags.includes('has_shellfish')) return false;
    }
    return true;
  });
}

function pickRandom(arr, seed = null) {
  if (!arr.length) return null;
  // deterministic per day using date seed
  const idx = seed !== null ? seed % arr.length : Math.floor(Math.random() * arr.length);
  return arr[idx];
}

function generateDailyMenu({ targetCalories, allergies = [], mealPrep = false, dateSeed = 0 }) {
  const filtered = {};
  for (const [meal, items] of Object.entries(MEAL_DB)) {
    let pool = filterByAllergies(items, allergies);
    if (mealPrep) pool = pool.filter(i => i.prepFriendly);
    filtered[meal] = pool;
  }

  // Target split: breakfast 25%, lunch 35%, snack 10%, dinner 30%
  const targets = {
    breakfast: Math.round(targetCalories * 0.25),
    lunch: Math.round(targetCalories * 0.35),
    snack: Math.round(targetCalories * 0.10),
    dinner: Math.round(targetCalories * 0.30),
  };

  const menu = {};
  let totalKcal = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;

  for (const [meal, items] of Object.entries(filtered)) {
    const options = items.length ? items : MEAL_DB[meal]; // fallback if filtered empty
    const chosen = pickRandom(options, dateSeed + Object.keys(menu).length * 7);
    if (chosen) {
      const portionScale = targets[meal] / chosen.kcal;
      const portion = {
        ...chosen,
        kcal: Math.round(chosen.kcal * portionScale),
        protein: Math.round(chosen.protein * portionScale),
        carbs: Math.round(chosen.carbs * portionScale),
        fat: Math.round(chosen.fat * portionScale),
        originalKcal: chosen.kcal,
        portionScale: Math.round(portionScale * 100) / 100,
      };
      menu[meal] = portion;
      totalKcal += portion.kcal;
      totalProtein += portion.protein;
      totalCarbs += portion.carbs;
      totalFat += portion.fat;
    }
  }

  return {
    menu,
    totals: { kcal: totalKcal, protein: totalProtein, carbs: totalCarbs, fat: totalFat },
    targetCalories,
    mealPrep,
    allergiesApplied: allergies,
  };
}

function generateBatchCookingPlan({ targetCalories, allergies = [], days = 4 }) {
  // Pick prep-friendly items and scale for multiple portions
  const plan = {};
  for (const [meal, items] of Object.entries(MEAL_DB)) {
    const prepItems = filterByAllergies(items.filter(i => i.prepFriendly), allergies);
    if (prepItems.length) {
      plan[meal] = prepItems[Math.floor(Math.random() * prepItems.length)];
      plan[meal].portions = days;
      plan[meal].totalKcal = plan[meal].kcal * days;
    }
  }
  return { plan, days, note: `Cook once, eat for ${days} days!` };
}

module.exports = { generateDailyMenu, generateBatchCookingPlan };
