// src/db/db.js
import Dexie from 'dexie'

export const db = new Dexie('FitLogDB')

db.version(1).stores({
  // Food database
  foods:        '++id, name, isCustom, addedViaPhoto',

  // Daily logs — one per day, keyed by YYYY-MM-DD
  foodEntries:  '++id, date, slot, foodId',
  weightEntries:'++id, date',
  waterEntries: '++id, date',

  // Workout
  sessions:     '++id, date',
  exercises:    '++id, sessionId, muscleGroup',
  sets:         '++id, exerciseId',

  // Weekly body measurements
  measurements: '++id, weekStart',

  // User profile (single row, id=1)
  profile:      '++id',

  // AI provider settings (single row, id=1)
  aiSettings:   '++id',
})

// ── Seed default foods on first run ──────────
db.on('populate', () => {
  db.foods.bulkAdd([
    { name:'Greek yoghurt',  caloriesPer100g:59,  proteinPer100g:10,  carbsPer100g:3.6, fatPer100g:0.4, isCustom:false },
    { name:'Oats',           caloriesPer100g:389, proteinPer100g:17,  carbsPer100g:66,  fatPer100g:7,   isCustom:false },
    { name:'Blueberries',    caloriesPer100g:57,  proteinPer100g:0.7, carbsPer100g:14,  fatPer100g:0.3, isCustom:false },
    { name:'Chicken breast', caloriesPer100g:165, proteinPer100g:31,  carbsPer100g:0,   fatPer100g:3.6, isCustom:false },
    { name:'Basmati rice',   caloriesPer100g:130, proteinPer100g:2.7, carbsPer100g:28,  fatPer100g:0.3, isCustom:false },
    { name:'Salmon fillet',  caloriesPer100g:208, proteinPer100g:20,  carbsPer100g:0,   fatPer100g:13,  isCustom:false },
    { name:'Broccoli',       caloriesPer100g:34,  proteinPer100g:2.8, carbsPer100g:7,   fatPer100g:0.4, isCustom:false },
    { name:'Eggs',           caloriesPer100g:155, proteinPer100g:13,  carbsPer100g:1.1, fatPer100g:11,  isCustom:false },
    { name:'Banana',         caloriesPer100g:89,  proteinPer100g:1.1, carbsPer100g:23,  fatPer100g:0.3, isCustom:false },
    { name:'Whey protein',   caloriesPer100g:400, proteinPer100g:80,  carbsPer100g:10,  fatPer100g:5,   isCustom:false },
    { name:'Olive oil',      caloriesPer100g:884, proteinPer100g:0,   carbsPer100g:0,   fatPer100g:100, isCustom:false },
  ])
  db.profile.add({
    name:'V', calorieGoal:2200, proteinGoal:160,
    carbGoal:220, fatGoal:70, waterGoalMl:2500, waterGlassMl:200,
  })
})

// ── Helpers ───────────────────────────────────

export const todayKey = () => new Date().toISOString().slice(0, 10)

export const macros = (food, grams) => {
  const f = grams / 100
  return {
    calories: food.caloriesPer100g * f,
    protein:  food.proteinPer100g  * f,
    carbs:    food.carbsPer100g    * f,
    fat:      food.fatPer100g      * f,
  }
}

export const sumMacros = (entries, foods) => {
  return entries.reduce((acc, e) => {
    const food = foods.find(f => f.id === e.foodId)
    if (!food) return acc
    const m = macros(food, e.grams)
    return {
      calories: acc.calories + m.calories,
      protein:  acc.protein  + m.protein,
      carbs:    acc.carbs    + m.carbs,
      fat:      acc.fat      + m.fat,
    }
  }, { calories:0, protein:0, carbs:0, fat:0 })
}

export const MUSCLE_GROUPS = ['chest','back','legs','arms','shoulders']

export const GROUP_COLORS = {
  chest:     '#3B8FF5',
  back:      '#22C98A',
  legs:      '#F5923B',
  arms:      '#9F7AFF',
  shoulders: '#F5C83B',
}

export const MEAL_SLOTS = ['Breakfast','Lunch','Dinner','Snacks','Out of scope']

// AI provider helpers
export const AI_PROVIDERS = { anthropic: 'Anthropic (Claude)', openai: 'OpenAI (GPT-4o)' }

export const getAISettings = () => db.aiSettings.toArray().then(r => r[0] || { provider: 'anthropic', apiKey: '' })

export const saveAISettings = async (provider, apiKey) => {
  const existing = await db.aiSettings.toArray()
  if (existing[0]) await db.aiSettings.update(existing[0].id, { provider, apiKey })
  else await db.aiSettings.add({ provider, apiKey })
}