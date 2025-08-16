import { Database } from '@/types/database'

type Food = Database['public']['Tables']['foods']['Row']
type NutritionGoals = Database['public']['Tables']['nutrition_goals']['Row']
type Profile = Database['public']['Tables']['profiles']['Row']

export interface NutritionCalculation {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

export interface MacroDistribution {
  proteinPercent: number
  carbsPercent: number
  fatPercent: number
}

// Calculate nutrition values for a given food and quantity
export function calculateFoodNutrition(food: Food, quantityGrams: number): NutritionCalculation {
  const factor = quantityGrams / 100 // Convert to per 100g

  return {
    calories: Math.round(food.calories_per_100g * factor),
    protein: Math.round(food.protein_per_100g * factor * 10) / 10,
    carbs: Math.round(food.carbs_per_100g * factor * 10) / 10,
    fat: Math.round(food.fat_per_100g * factor * 10) / 10,
    fiber: Math.round((food.fiber_per_100g || 0) * factor * 10) / 10
  }
}

// Calculate total nutrition from multiple foods
export function calculateTotalNutrition(foods: { food: Food; quantity: number }[]): NutritionCalculation {
  return foods.reduce((total, item) => {
    const nutrition = calculateFoodNutrition(item.food, item.quantity)
    return {
      calories: total.calories + nutrition.calories,
      protein: total.protein + nutrition.protein,
      carbs: total.carbs + nutrition.carbs,
      fat: total.fat + nutrition.fat,
      fiber: total.fiber + nutrition.fiber
    }
  }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
}

// Calculate macro distribution percentages
export function calculateMacroDistribution(nutrition: NutritionCalculation): MacroDistribution {
  const totalCalories = nutrition.calories || 1 // Avoid division by zero
  
  const proteinCalories = nutrition.protein * 4
  const carbsCalories = nutrition.carbs * 4
  const fatCalories = nutrition.fat * 9

  return {
    proteinPercent: Math.round((proteinCalories / totalCalories) * 100),
    carbsPercent: Math.round((carbsCalories / totalCalories) * 100),
    fatPercent: Math.round((fatCalories / totalCalories) * 100)
  }
}

// Dr. Galpin's nutrition recommendations
export interface GalpinRecommendations {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  proteinPerKg: number
  hydrationMl: number
}

export function calculateGalpinRecommendations(
  profile: Profile,
  goals?: NutritionGoals,
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' = 'moderate'
): GalpinRecommendations | null {
  if (!profile.weight_kg) return null

  const weight = profile.weight_kg
  const height = profile.height_cm || 170 // Default height
  const age = profile.birth_date 
    ? new Date().getFullYear() - new Date(profile.birth_date).getFullYear() 
    : 30 // Default age

  // Activity multipliers
  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  }

  // BMR calculation using Mifflin-St Jeor Equation (assumes male for now)
  const bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5
  const calories = Math.round(bmr * activityMultipliers[activityLevel])

  // Dr. Galpin's protein recommendations: 1.6-2.2g per kg for athletes
  const proteinPerKg = goals?.protein_per_kg || 2.0
  const protein = Math.round(weight * proteinPerKg)

  // Carb and fat distribution based on diet type
  let carbPercent = 0.45
  let fatPercent = 0.25

  if (goals?.diet_type === 'low_carb') {
    carbPercent = 0.25
    fatPercent = 0.45
  } else if (goals?.diet_type === 'keto') {
    carbPercent = 0.05
    fatPercent = 0.70
  } else if (goals?.diet_type === 'paleo') {
    carbPercent = 0.35
    fatPercent = 0.35
  }

  const proteinCalories = protein * 4
  const remainingCalories = calories - proteinCalories
  const carbs = Math.round((remainingCalories * carbPercent) / 4)
  const fat = Math.round((remainingCalories * fatPercent) / 9)

  // Fiber: 14g per 1000 calories (general recommendation)
  const fiber = Math.round((calories / 1000) * 14)

  // Hydration: minimum 35ml per kg bodyweight
  const hydrationMl = Math.round(weight * 35)

  return {
    calories,
    protein,
    carbs,
    fat,
    fiber,
    proteinPerKg,
    hydrationMl
  }
}

// Meal timing recommendations based on Dr. Galpin's protocols
export interface MealTimingRecommendation {
  mealType: string
  title: string
  description: string
  timing: string
  macroFocus: string
  galpinNotes: string
}

export function getGalpinMealTimingRecommendations(
  trainingTime?: string,
  trainingType?: 'strength' | 'endurance' | 'mixed'
): MealTimingRecommendation[] {
  const baseRecommendations: MealTimingRecommendation[] = [
    {
      mealType: 'breakfast',
      title: 'Morning Fuel',
      description: 'Start your day with balanced macronutrients',
      timing: '30-60 minutes after waking',
      macroFocus: 'Moderate protein (20-30g), complex carbs',
      galpinNotes: 'Protein synthesis peaks in morning. Include leucine-rich sources.'
    },
    {
      mealType: 'lunch',
      title: 'Midday Balance',
      description: 'Maintain energy and satiety through afternoon',
      timing: '4-6 hours after breakfast',
      macroFocus: 'Balanced macros, emphasis on vegetables',
      galpinNotes: 'Focus on micronutrient density. Good time for colorful vegetables.'
    },
    {
      mealType: 'dinner',
      title: 'Evening Recovery',
      description: 'Support overnight recovery and sleep quality',
      timing: '2-3 hours before bed',
      macroFocus: 'Moderate protein, lower carbs (unless training)',
      galpinNotes: 'Avoid large meals close to bedtime. Consider magnesium-rich foods.'
    }
  ]

  // Add training-specific recommendations
  if (trainingTime && trainingType) {
    if (trainingType === 'endurance') {
      baseRecommendations.push({
        mealType: 'pre_workout',
        title: 'Endurance Pre-Fuel',
        description: 'Carbohydrate loading for sustained energy',
        timing: '1-4 hours before training',
        macroFocus: '1-4g carbs per kg bodyweight',
        galpinNotes: 'Critical for endurance >60min. Focus on easily digestible carbs.'
      })
      
      baseRecommendations.push({
        mealType: 'post_workout',
        title: 'Endurance Recovery',
        description: 'Rapid glycogen replenishment',
        timing: 'Within 30 minutes post-training',
        macroFocus: '1-1.2g carbs per kg + 20-25g protein',
        galpinNotes: 'Golden window for glycogen resynthesis. 3:1 or 4:1 carb:protein ratio.'
      })
    } else if (trainingType === 'strength') {
      baseRecommendations.push({
        mealType: 'pre_workout',
        title: 'Strength Pre-Load',
        description: 'Moderate fuel for power output',
        timing: '1-2 hours before training',
        macroFocus: 'Moderate carbs, caffeine optional',
        galpinNotes: 'Less critical than endurance. Avoid training completely fasted for strength.'
      })
      
      baseRecommendations.push({
        mealType: 'post_workout',
        title: 'Strength Recovery',
        description: 'Muscle protein synthesis optimization',
        timing: 'Within 2 hours post-training',
        macroFocus: '25-40g high-quality protein',
        galpinNotes: 'Leucine content matters. 2.5-3g leucine per serving optimal.'
      })
    }
  }

  return baseRecommendations
}

// Progress tracking utilities
export function calculateNutritionProgress(
  current: NutritionCalculation,
  goals: NutritionGoals
): { [key: string]: { current: number; goal: number; percentage: number; status: 'low' | 'good' | 'high' } } {
  const progress = {
    calories: {
      current: current.calories,
      goal: goals.daily_calories || 0,
      percentage: 0,
      status: 'low' as const
    },
    protein: {
      current: current.protein,
      goal: goals.daily_protein || 0,
      percentage: 0,
      status: 'low' as const
    },
    carbs: {
      current: current.carbs,
      goal: goals.daily_carbs || 0,
      percentage: 0,
      status: 'low' as const
    },
    fat: {
      current: current.fat,
      goal: goals.daily_fat || 0,
      percentage: 0,
      status: 'low' as const
    },
    fiber: {
      current: current.fiber,
      goal: goals.daily_fiber || 0,
      percentage: 0,
      status: 'low' as const
    }
  }

  // Calculate percentages and status
  Object.keys(progress).forEach(key => {
    const item = progress[key as keyof typeof progress]
    if (item.goal > 0) {
      item.percentage = Math.round((item.current / item.goal) * 100)
      
      if (item.percentage < 70) {
        item.status = 'low'
      } else if (item.percentage <= 110) {
        item.status = 'good'
      } else {
        item.status = 'high'
      }
    }
  })

  return progress
}

// Food database utilities
export function searchFoods(foods: Food[], searchTerm: string, category?: string): Food[] {
  let filtered = foods

  if (searchTerm) {
    const term = searchTerm.toLowerCase()
    filtered = filtered.filter(food => 
      food.name.toLowerCase().includes(term) ||
      (food.brand && food.brand.toLowerCase().includes(term))
    )
  }

  if (category && category !== 'all') {
    filtered = filtered.filter(food => food.category === category)
  }

  return filtered.sort((a, b) => {
    // Prioritize verified foods
    if (a.is_verified && !b.is_verified) return -1
    if (!a.is_verified && b.is_verified) return 1
    
    // Then sort by name
    return a.name.localeCompare(b.name)
  })
}

// Meal planning utilities
export function generateMealPlan(
  goals: NutritionGoals,
  preferences: {
    mealsPerDay: number
    dietaryRestrictions: string[]
    preferredFoods: string[]
  }
) {
  // This would be a more complex algorithm in a real app
  // For now, return a basic structure
  return {
    totalCalories: goals.daily_calories || 2000,
    meals: preferences.mealsPerDay,
    distribution: {
      breakfast: 0.25,
      lunch: 0.30,
      dinner: 0.25,
      snacks: 0.20
    }
  }
}