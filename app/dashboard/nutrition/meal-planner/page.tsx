'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Database } from '@/types/database'
import { useLanguage } from '@/lib/language-context'
import { Plus, Search, Clock, Utensils, Target, ChefHat } from 'lucide-react'

type Food = Database['public']['Tables']['foods']['Row']
type Meal = Database['public']['Tables']['meals']['Row']
type MealTemplate = Database['public']['Tables']['meal_templates']['Row']

export default function MealPlannerPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout'>('breakfast')
  const [foods, setFoods] = useState<Food[]>([])
  const [selectedFoods, setSelectedFoods] = useState<{ food: Food; quantity: number }[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [mealTemplates, setMealTemplates] = useState<MealTemplate[]>([])
  const [showTemplates, setShowTemplates] = useState(false)
  const [mealName, setMealName] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  
  const supabase = createClient()
  const { t } = useLanguage()

  useEffect(() => {
    fetchFoods()
    fetchMealTemplates()
  }, [])

  const fetchFoods = async () => {
    try {
      const { data, error } = await supabase
        .from('foods')
        .select('*')
        .ilike('name', `%${searchTerm}%`)
        .limit(50)

      if (error) throw error
      setFoods(data || [])
    } catch (error) {
      console.error('Error fetching foods:', error)
    }
  }

  const fetchMealTemplates = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('meal_templates')
        .select('*')
        .or(`user_id.eq.${user.id},is_public.eq.true`)
        .eq('meal_type', mealType)

      if (error) throw error
      setMealTemplates(data || [])
    } catch (error) {
      console.error('Error fetching meal templates:', error)
    }
  }

  useEffect(() => {
    fetchFoods()
  }, [searchTerm])

  useEffect(() => {
    fetchMealTemplates()
  }, [mealType])

  const addFood = (food: Food) => {
    const existingIndex = selectedFoods.findIndex(item => item.food.id === food.id)
    if (existingIndex >= 0) {
      // Increase quantity if food already exists
      const newSelectedFoods = [...selectedFoods]
      newSelectedFoods[existingIndex].quantity += 100 // Add 100g
      setSelectedFoods(newSelectedFoods)
    } else {
      setSelectedFoods([...selectedFoods, { food, quantity: 100 }])
    }
  }

  const updateFoodQuantity = (foodId: string, quantity: number) => {
    setSelectedFoods(selectedFoods.map(item => 
      item.food.id === foodId ? { ...item, quantity } : item
    ))
  }

  const removeFood = (foodId: string) => {
    setSelectedFoods(selectedFoods.filter(item => item.food.id !== foodId))
  }

  const calculateNutrition = (food: Food, quantity: number) => {
    const factor = quantity / 100 // Convert to per 100g
    return {
      calories: Math.round(food.calories_per_100g * factor),
      protein: Math.round(food.protein_per_100g * factor * 10) / 10,
      carbs: Math.round(food.carbs_per_100g * factor * 10) / 10,
      fat: Math.round(food.fat_per_100g * factor * 10) / 10,
      fiber: Math.round((food.fiber_per_100g || 0) * factor * 10) / 10
    }
  }

  const getTotalNutrition = () => {
    return selectedFoods.reduce((total, item) => {
      const nutrition = calculateNutrition(item.food, item.quantity)
      return {
        calories: total.calories + nutrition.calories,
        protein: total.protein + nutrition.protein,
        carbs: total.carbs + nutrition.carbs,
        fat: total.fat + nutrition.fat,
        fiber: total.fiber + nutrition.fiber
      }
    }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
  }

  const saveMeal = async () => {
    if (selectedFoods.length === 0) return

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const totalNutrition = getTotalNutrition()

      // Create meal
      const { data: mealData, error: mealError } = await supabase
        .from('meals')
        .insert({
          user_id: user.id,
          date: selectedDate,
          meal_type: mealType,
          name: mealName || null,
          total_calories: totalNutrition.calories,
          total_protein: totalNutrition.protein,
          total_carbs: totalNutrition.carbs,
          total_fat: totalNutrition.fat,
          total_fiber: totalNutrition.fiber,
          notes: notes || null
        })
        .select()
        .single()

      if (mealError) throw mealError

      // Add foods to meal
      const mealFoodsData = selectedFoods.map(item => {
        const nutrition = calculateNutrition(item.food, item.quantity)
        return {
          meal_id: mealData.id,
          food_id: item.food.id,
          quantity_g: item.quantity,
          calories: nutrition.calories,
          protein: nutrition.protein,
          carbs: nutrition.carbs,
          fat: nutrition.fat,
          fiber: nutrition.fiber
        }
      })

      const { error: foodsError } = await supabase
        .from('meal_foods')
        .insert(mealFoodsData)

      if (foodsError) throw foodsError

      // Reset form
      setSelectedFoods([])
      setMealName('')
      setNotes('')
      
      alert(t('nutrition.mealSaved'))
    } catch (error) {
      console.error('Error saving meal:', error)
      alert('Error saving meal')
    } finally {
      setLoading(false)
    }
  }

  const applyTemplate = async (template: MealTemplate) => {
    try {
      // Fetch template foods
      const { data: templateFoods, error } = await supabase
        .from('meal_template_foods')
        .select(`
          quantity_g,
          foods (*)
        `)
        .eq('template_id', template.id)

      if (error) throw error

      const newSelectedFoods = templateFoods?.map(tf => ({
        food: tf.foods as Food,
        quantity: tf.quantity_g
      })) || []

      setSelectedFoods(newSelectedFoods)
      setMealName(template.name)
      setShowTemplates(false)
    } catch (error) {
      console.error('Error applying template:', error)
    }
  }

  const mealTypeOptions = [
    { value: 'breakfast', label: t('nutrition.breakfast'), icon: '🌅' },
    { value: 'lunch', label: t('nutrition.lunch'), icon: '☀️' },
    { value: 'dinner', label: t('nutrition.dinner'), icon: '🌙' },
    { value: 'snack_1', label: t('nutrition.snack1'), icon: '🍎' },
    { value: 'snack_2', label: t('nutrition.snack2'), icon: '🥜' },
    { value: 'pre_workout', label: t('nutrition.preWorkout'), icon: '💪' },
    { value: 'post_workout', label: t('nutrition.postWorkout'), icon: '🔋' }
  ]

  const totalNutrition = getTotalNutrition()

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {t('nutrition.mealPlanner')}
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          {t('nutrition.mealPlannerDesc')}
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Meal Builder */}
        <div className="lg:col-span-2 space-y-6">
          {/* Meal Configuration */}
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('nutrition.mealConfiguration')}
            </h2>
            
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('common.date')}
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('nutrition.mealType')}
                </label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                >
                  {mealTypeOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.icon} {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('nutrition.mealName')} ({t('common.optional')})
              </label>
              <input
                type="text"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder={t('nutrition.mealNamePlaceholder')}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="flex items-center space-x-2 px-4 py-2 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-800/50 transition-all"
              >
                <ChefHat className="w-4 h-4" />
                <span>{t('nutrition.useTemplate')}</span>
              </button>
            </div>
          </div>

          {/* Templates */}
          {showTemplates && (
            <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t('nutrition.availableTemplates')}
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {mealTemplates.map(template => (
                  <div
                    key={template.id}
                    onClick={() => applyTemplate(template)}
                    className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-all"
                  >
                    <h4 className="font-medium text-gray-900 dark:text-white">
                      {template.name}
                    </h4>
                    {template.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                        {template.description}
                      </p>
                    )}
                    <div className="flex space-x-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                      <span>{template.total_calories} kcal</span>
                      <span>{template.total_protein}g protein</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Food Search */}
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('nutrition.addFoods')}
            </h2>
            
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('nutrition.searchFoods')}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
              {foods.map(food => (
                <div
                  key={food.id}
                  onClick={() => addFood(food)}
                  className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-all"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        {food.name}
                      </h4>
                      {food.brand && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {food.brand}
                        </p>
                      )}
                      <div className="flex space-x-4 mt-1 text-xs text-gray-600 dark:text-gray-300">
                        <span>{food.calories_per_100g} kcal</span>
                        <span>{food.protein_per_100g}g protein</span>
                        <span>{food.carbs_per_100g}g carbs</span>
                        <span>{food.fat_per_100g}g fat</span>
                      </div>
                    </div>
                    <Plus className="w-5 h-5 text-blue-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Meal Summary */}
        <div className="space-y-6">
          {/* Nutrition Summary */}
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('nutrition.nutritionSummary')}
            </h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300">Calories</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {totalNutrition.calories} kcal
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300">Protein</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {totalNutrition.protein}g
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300">Carbs</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {totalNutrition.carbs}g
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300">Fat</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {totalNutrition.fat}g
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-300">Fiber</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {totalNutrition.fiber}g
                </span>
              </div>
            </div>
          </div>

          {/* Selected Foods */}
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {t('nutrition.selectedFoods')}
            </h2>
            
            {selectedFoods.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                {t('nutrition.noFoodsSelected')}
              </p>
            ) : (
              <div className="space-y-3">
                {selectedFoods.map(item => {
                  const nutrition = calculateNutrition(item.food, item.quantity)
                  return (
                    <div key={item.food.id} className="p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 dark:text-white text-sm">
                            {item.food.name}
                          </h4>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {nutrition.calories} kcal • {nutrition.protein}g protein
                          </div>
                        </div>
                        <button
                          onClick={() => removeFood(item.food.id)}
                          className="text-red-500 hover:text-red-700 text-sm"
                        >
                          ×
                        </button>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateFoodQuantity(item.food.id, Number(e.target.value))}
                          className="w-20 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        />
                        <span className="text-sm text-gray-500 dark:text-gray-400">g</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t('common.notes')} ({t('common.optional')})
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder={t('nutrition.notesPlaceholder')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>

          {/* Save Button */}
          <button
            onClick={saveMeal}
            disabled={selectedFoods.length === 0 || loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? t('common.saving') : t('nutrition.saveMeal')}
          </button>
        </div>
      </div>
    </div>
  )
}