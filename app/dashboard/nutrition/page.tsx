'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Database } from '@/types/database'
import { useLanguage } from '@/lib/language-context'
import { Plus, Search, Calendar, Target, TrendingUp } from 'lucide-react'

type Meal = Database['public']['Tables']['meals']['Row']
type NutritionGoals = Database['public']['Tables']['nutrition_goals']['Row']

export default function NutritionPage() {
  const [meals, setMeals] = useState<Meal[]>([])
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [showMealForm, setShowMealForm] = useState(false)
  const [dailyTotals, setDailyTotals] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0
  })
  const supabase = createClient()
  const { t } = useLanguage()

  useEffect(() => {
    fetchNutritionData()
  }, [selectedDate])

  const fetchNutritionData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch meals for selected date
      const { data: mealsData, error: mealsError } = await supabase
        .from('meals')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', selectedDate)
        .order('created_at', { ascending: true })

      if (mealsError) throw mealsError

      // Fetch nutrition goals
      const { data: goalsData, error: goalsError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (goalsError && goalsError.code !== 'PGRST116') throw goalsError

      setMeals(mealsData || [])
      setNutritionGoals(goalsData)

      // Calculate daily totals
      const totals = (mealsData || []).reduce((acc, meal) => ({
        calories: acc.calories + (meal.total_calories || 0),
        protein: acc.protein + (meal.total_protein || 0),
        carbs: acc.carbs + (meal.total_carbs || 0),
        fat: acc.fat + (meal.total_fat || 0),
        fiber: acc.fiber + (meal.total_fiber || 0)
      }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })

      setDailyTotals(totals)
    } catch (error) {
      console.error('Error fetching nutrition data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getMealTypeDisplay = (mealType: string | null) => {
    const mealTypes = {
      breakfast: t('nutrition.breakfast'),
      lunch: t('nutrition.lunch'),
      dinner: t('nutrition.dinner'),
      snack_1: t('nutrition.snack1'),
      snack_2: t('nutrition.snack2'),
      pre_workout: t('nutrition.preWorkout'),
      post_workout: t('nutrition.postWorkout')
    }
    return mealTypes[mealType as keyof typeof mealTypes] || mealType || 'Unknown'
  }

  const getProgressPercentage = (current: number, goal: number | null) => {
    if (!goal) return 0
    return Math.min((current / goal) * 100, 100)
  }

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-500'
    if (percentage >= 70) return 'bg-yellow-500'
    return 'bg-blue-500'
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {t('nutrition.title')}
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              {t('nutrition.subtitle')}
            </p>
          </div>
          <div className="flex space-x-4">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
            <button
              onClick={() => setShowMealForm(true)}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>{t('nutrition.logMeal')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Daily Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Calories */}
        <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t('nutrition.calories')}
            </h3>
            <Target className="w-6 h-6 text-orange-500" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {Math.round(dailyTotals.calories)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                / {nutritionGoals?.daily_calories || '?'} kcal
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${getProgressColor(
                  getProgressPercentage(dailyTotals.calories, nutritionGoals?.daily_calories)
                )}`}
                style={{
                  width: `${getProgressPercentage(dailyTotals.calories, nutritionGoals?.daily_calories)}%`
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Protein */}
        <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t('nutrition.protein')}
            </h3>
            <TrendingUp className="w-6 h-6 text-red-500" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {Math.round(dailyTotals.protein)}g
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                / {nutritionGoals?.daily_protein || '?'}g
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${getProgressColor(
                  getProgressPercentage(dailyTotals.protein, nutritionGoals?.daily_protein)
                )}`}
                style={{
                  width: `${getProgressPercentage(dailyTotals.protein, nutritionGoals?.daily_protein)}%`
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Carbohydrates */}
        <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t('nutrition.carbs')}
            </h3>
            <Calendar className="w-6 h-6 text-blue-500" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {Math.round(dailyTotals.carbs)}g
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                / {nutritionGoals?.daily_carbs || '?'}g
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${getProgressColor(
                  getProgressPercentage(dailyTotals.carbs, nutritionGoals?.daily_carbs)
                )}`}
                style={{
                  width: `${getProgressPercentage(dailyTotals.carbs, nutritionGoals?.daily_carbs)}%`
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Fat */}
        <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {t('nutrition.fat')}
            </h3>
            <Search className="w-6 h-6 text-green-500" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {Math.round(dailyTotals.fat)}g
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                / {nutritionGoals?.daily_fat || '?'}g
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${getProgressColor(
                  getProgressPercentage(dailyTotals.fat, nutritionGoals?.daily_fat)
                )}`}
                style={{
                  width: `${getProgressPercentage(dailyTotals.fat, nutritionGoals?.daily_fat)}%`
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Galpin Protocol Recommendations */}
      <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-sm p-6 rounded-xl border border-purple-200 dark:border-purple-500/30 mb-8">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          🧬 Dr. Galpin's Nutrition Protocols
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900 dark:text-white">Protein Timing</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              • Aim for 1.6-2.2g per kg body weight daily
              • 20-40g protein per meal for optimal muscle protein synthesis
              • Post-workout: 25-40g within 2 hours
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900 dark:text-white">Carbohydrate Strategy</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              • Endurance training: 1-4g per kg 1-4 hours before
              • Post-workout: 1-1.2g per kg within 30 minutes
              • Strength training: Less critical unless multiple sessions
            </p>
          </div>
        </div>
      </div>

      {/* Meals List */}
      <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
        <div className="p-6 border-b border-gray-200 dark:border-white/10">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {t('nutrition.mealsForDate', { date: new Date(selectedDate).toLocaleDateString() })}
          </h2>
        </div>
        
        {meals.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              {t('nutrition.noMealsLogged')}
            </p>
            <button
              onClick={() => setShowMealForm(true)}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all"
            >
              {t('nutrition.logFirstMeal')}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-white/10">
            {meals.map((meal) => (
              <div key={meal.id} className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                        {getMealTypeDisplay(meal.meal_type)}
                      </span>
                      {meal.name && (
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {meal.name}
                        </h3>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Calories</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {Math.round(meal.total_calories || 0)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Protein</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {Math.round(meal.total_protein || 0)}g
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Carbs</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {Math.round(meal.total_carbs || 0)}g
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Fat</p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {Math.round(meal.total_fat || 0)}g
                        </p>
                      </div>
                    </div>
                    
                    {meal.notes && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                        {meal.notes}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <button className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            {t('nutrition.mealTemplates')}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t('nutrition.mealTemplatesDesc')}
          </p>
        </button>
        
        <button className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            {t('nutrition.nutritionGoals')}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t('nutrition.nutritionGoalsDesc')}
          </p>
        </button>
        
        <button className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            {t('nutrition.foodDatabase')}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t('nutrition.foodDatabaseDesc')}
          </p>
        </button>
      </div>
    </div>
  )
}