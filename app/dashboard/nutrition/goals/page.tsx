'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Database } from '@/types/database'
import { useLanguage } from '@/lib/language-context'
import { Target, Calculator, Info, Save, User, Activity } from 'lucide-react'

type NutritionGoals = Database['public']['Tables']['nutrition_goals']['Row']
type Profile = Database['public']['Tables']['profiles']['Row']

export default function NutritionGoalsPage() {
  const [nutritionGoals, setNutritionGoals] = useState<NutritionGoals | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  
  const [formData, setFormData] = useState({
    daily_calories: '',
    daily_protein: '',
    daily_carbs: '',
    daily_fat: '',
    daily_fiber: '',
    protein_per_kg: '2.0',
    carb_timing_strategy: 'balanced' as 'balanced' | 'pre_workout' | 'post_workout' | 'time_restricted',
    diet_type: 'standard' as 'standard' | 'low_carb' | 'keto' | 'paleo' | 'vegetarian' | 'vegan' | 'intermittent_fasting'
  })

  const supabase = createClient()
  const { t } = useLanguage()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch nutrition goals
      const { data: goalsData, error: goalsError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .single()

      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (goalsError && goalsError.code !== 'PGRST116') throw goalsError
      if (profileError && profileError.code !== 'PGRST116') throw profileError

      setNutritionGoals(goalsData)
      setProfile(profileData)

      if (goalsData) {
        setFormData({
          daily_calories: goalsData.daily_calories?.toString() || '',
          daily_protein: goalsData.daily_protein?.toString() || '',
          daily_carbs: goalsData.daily_carbs?.toString() || '',
          daily_fat: goalsData.daily_fat?.toString() || '',
          daily_fiber: goalsData.daily_fiber?.toString() || '',
          protein_per_kg: goalsData.protein_per_kg?.toString() || '2.0',
          carb_timing_strategy: goalsData.carb_timing_strategy || 'balanced',
          diet_type: goalsData.diet_type || 'standard'
        })
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateRecommendations = () => {
    if (!profile?.weight_kg) return null

    const weight = profile.weight_kg
    const activityMultiplier = 1.6 // Moderate activity level
    
    // BMR calculation (Mifflin-St Jeor Equation)
    let bmr = 0
    if (profile.height_cm && profile.birth_date) {
      const age = new Date().getFullYear() - new Date(profile.birth_date).getFullYear()
      // Assuming male for now (you could add gender to profile)
      bmr = (10 * weight) + (6.25 * profile.height_cm) - (5 * age) + 5
    }

    const calories = Math.round(bmr * activityMultiplier)
    
    // Dr. Galpin's protein recommendations
    const proteinPerKg = parseFloat(formData.protein_per_kg)
    const protein = Math.round(weight * proteinPerKg)
    
    // Carbs and fat based on diet type
    let carbPercent = 0.4
    let fatPercent = 0.3
    
    if (formData.diet_type === 'low_carb') {
      carbPercent = 0.2
      fatPercent = 0.5
    } else if (formData.diet_type === 'keto') {
      carbPercent = 0.05
      fatPercent = 0.75
    }
    
    const proteinCalories = protein * 4
    const remainingCalories = calories - proteinCalories
    const carbs = Math.round((remainingCalories * carbPercent) / 4)
    const fat = Math.round((remainingCalories * fatPercent) / 9)
    const fiber = Math.round(weight * 0.4) // 0.4g per kg bodyweight

    return {
      calories,
      protein,
      carbs,
      fat,
      fiber
    }
  }

  const applyRecommendations = () => {
    const recommendations = calculateRecommendations()
    if (recommendations) {
      setFormData({
        ...formData,
        daily_calories: recommendations.calories.toString(),
        daily_protein: recommendations.protein.toString(),
        daily_carbs: recommendations.carbs.toString(),
        daily_fat: recommendations.fat.toString(),
        daily_fiber: recommendations.fiber.toString()
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const goalsData = {
        user_id: user.id,
        daily_calories: formData.daily_calories ? parseInt(formData.daily_calories) : null,
        daily_protein: formData.daily_protein ? parseInt(formData.daily_protein) : null,
        daily_carbs: formData.daily_carbs ? parseInt(formData.daily_carbs) : null,
        daily_fat: formData.daily_fat ? parseInt(formData.daily_fat) : null,
        daily_fiber: formData.daily_fiber ? parseInt(formData.daily_fiber) : null,
        protein_per_kg: parseFloat(formData.protein_per_kg),
        carb_timing_strategy: formData.carb_timing_strategy,
        diet_type: formData.diet_type,
        updated_at: new Date().toISOString()
      }

      if (nutritionGoals) {
        // Update existing
        const { error } = await supabase
          .from('nutrition_goals')
          .update(goalsData)
          .eq('user_id', user.id)

        if (error) throw error
      } else {
        // Create new
        const { error } = await supabase
          .from('nutrition_goals')
          .insert(goalsData)

        if (error) throw error
      }

      alert(t('nutrition.goalsSaved'))
      fetchData()
    } catch (error) {
      console.error('Error saving goals:', error)
      alert('Error saving goals')
    } finally {
      setSaving(false)
    }
  }

  const recommendations = calculateRecommendations()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400"></div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {t('nutrition.nutritionGoals')}
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          {t('nutrition.nutritionGoalsDesc')}
        </p>
      </div>

      {/* Dr. Galpin's Recommendations */}
      <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 backdrop-blur-sm p-6 rounded-xl border border-purple-200 dark:border-purple-500/30 mb-8">
        <div className="flex items-start space-x-3 mb-4">
          <Info className="w-6 h-6 text-purple-500 mt-0.5" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              🧬 Dr. Galpin's Nutrition Guidelines
            </h3>
            <div className="mt-2 text-sm text-gray-600 dark:text-gray-300 space-y-2">
              <p><strong>Protein:</strong> 1.6-2.2g per kg bodyweight for athletes (optimal muscle protein synthesis)</p>
              <p><strong>Timing:</strong> 20-40g protein per meal, spread evenly throughout the day</p>
              <p><strong>Post-workout:</strong> 25-40g protein within 2 hours (leucine-rich sources preferred)</p>
              <p><strong>Carbohydrates:</strong> Critical for endurance, less so for strength (unless multiple daily sessions)</p>
              <p><strong>Hydration:</strong> Minimum 35ml per kg bodyweight daily, more during training</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Goals Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
              <div className="flex items-center space-x-2 mb-4">
                <User className="w-5 h-5 text-blue-500" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {t('nutrition.basicInfo')}
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.dietType')}
                  </label>
                  <select
                    value={formData.diet_type}
                    onChange={(e) => setFormData({ ...formData, diet_type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="standard">{t('nutrition.dietTypes.standard')}</option>
                    <option value="low_carb">{t('nutrition.dietTypes.lowCarb')}</option>
                    <option value="keto">{t('nutrition.dietTypes.keto')}</option>
                    <option value="paleo">{t('nutrition.dietTypes.paleo')}</option>
                    <option value="vegetarian">{t('nutrition.dietTypes.vegetarian')}</option>
                    <option value="vegan">{t('nutrition.dietTypes.vegan')}</option>
                    <option value="intermittent_fasting">{t('nutrition.dietTypes.intermittentFasting')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.carbTimingStrategy')}
                  </label>
                  <select
                    value={formData.carb_timing_strategy}
                    onChange={(e) => setFormData({ ...formData, carb_timing_strategy: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="balanced">{t('nutrition.carbTiming.balanced')}</option>
                    <option value="pre_workout">{t('nutrition.carbTiming.preWorkout')}</option>
                    <option value="post_workout">{t('nutrition.carbTiming.postWorkout')}</option>
                    <option value="time_restricted">{t('nutrition.carbTiming.timeRestricted')}</option>
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('nutrition.proteinPerKg')} (g/kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="1.0"
                  max="3.0"
                  value={formData.protein_per_kg}
                  onChange={(e) => setFormData({ ...formData, protein_per_kg: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Recommended: 1.6-2.2g/kg for athletes
                </p>
              </div>
            </div>

            {/* Daily Targets */}
            <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Target className="w-5 h-5 text-green-500" />
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {t('nutrition.dailyTargets')}
                  </h2>
                </div>
                {profile?.weight_kg && (
                  <button
                    type="button"
                    onClick={applyRecommendations}
                    className="flex items-center space-x-2 px-4 py-2 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-800/50 transition-all"
                  >
                    <Calculator className="w-4 h-4" />
                    <span>{t('nutrition.useRecommended')}</span>
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.dailyCalories')} (kcal)
                  </label>
                  <input
                    type="number"
                    value={formData.daily_calories}
                    onChange={(e) => setFormData({ ...formData, daily_calories: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.dailyProtein')} (g)
                  </label>
                  <input
                    type="number"
                    value={formData.daily_protein}
                    onChange={(e) => setFormData({ ...formData, daily_protein: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.dailyCarbs')} (g)
                  </label>
                  <input
                    type="number"
                    value={formData.daily_carbs}
                    onChange={(e) => setFormData({ ...formData, daily_carbs: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.dailyFat')} (g)
                  </label>
                  <input
                    type="number"
                    value={formData.daily_fat}
                    onChange={(e) => setFormData({ ...formData, daily_fat: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('nutrition.dailyFiber')} (g)
                  </label>
                  <input
                    type="number"
                    value={formData.daily_fiber}
                    onChange={(e) => setFormData({ ...formData, daily_fiber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? t('common.saving') : t('nutrition.saveGoals')}</span>
            </button>
          </form>
        </div>

        {/* Recommendations Sidebar */}
        <div className="space-y-6">
          {recommendations && profile?.weight_kg && (
            <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t('nutrition.recommendedTargets')}
              </h3>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-300">Calories</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {recommendations.calories} kcal
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-300">Protein</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {recommendations.protein}g
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-300">Carbs</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {recommendations.carbs}g
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-300">Fat</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {recommendations.fat}g
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-300">Fiber</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {recommendations.fiber}g
                  </span>
                </div>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
                * Based on {profile.weight_kg}kg bodyweight and moderate activity level
              </p>
            </div>
          )}

          {!profile?.weight_kg && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-xl border border-yellow-200 dark:border-yellow-500/30">
              <div className="flex items-start space-x-2">
                <Info className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-800 dark:text-yellow-200">
                    {t('nutrition.needsProfile')}
                  </h4>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                    {t('nutrition.needsProfileDesc')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Meal Distribution */}
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10">
            <div className="flex items-center space-x-2 mb-4">
              <Activity className="w-5 h-5 text-orange-500" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t('nutrition.mealDistribution')}
              </h3>
            </div>
            
            <div className="space-y-3 text-sm">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">Breakfast (25%)</h4>
                <p className="text-gray-600 dark:text-gray-300">
                  Higher protein, moderate carbs
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">Lunch (30%)</h4>
                <p className="text-gray-600 dark:text-gray-300">
                  Balanced macronutrients
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">Dinner (25%)</h4>
                <p className="text-gray-600 dark:text-gray-300">
                  Lower carbs, higher vegetables
                </p>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white">Snacks (20%)</h4>
                <p className="text-gray-600 dark:text-gray-300">
                  Pre/post workout timing
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}