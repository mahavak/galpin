'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Database } from '@/types/database'
import { useLanguage } from '@/lib/language-context'
import { Plus, Search, Star, Clock, Users, ChefHat, BookOpen } from 'lucide-react'

type MealTemplate = Database['public']['Tables']['meal_templates']['Row']

export default function MealTemplatesPage() {
  const [templates, setTemplates] = useState<MealTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedMealType, setSelectedMealType] = useState<string>('all')
  const [showPublicOnly, setShowPublicOnly] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<MealTemplate | null>(null)
  
  const supabase = createClient()
  const { t } = useLanguage()

  useEffect(() => {
    fetchTemplates()
  }, [selectedMealType, showPublicOnly, searchTerm])

  const fetchTemplates = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      let query = supabase
        .from('meal_templates')
        .select('*')

      // Filter by user or public templates
      if (showPublicOnly) {
        query = query.eq('is_public', true)
      } else {
        query = query.or(`user_id.eq.${user.id},is_public.eq.true`)
      }

      // Filter by meal type
      if (selectedMealType !== 'all') {
        query = query.eq('meal_type', selectedMealType)
      }

      // Search filter
      if (searchTerm) {
        query = query.ilike('name', `%${searchTerm}%`)
      }

      query = query.order('created_at', { ascending: false })

      const { data, error } = await query

      if (error) throw error
      setTemplates(data || [])
    } catch (error) {
      console.error('Error fetching templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const mealTypeOptions = [
    { value: 'all', label: t('nutrition.allMealTypes'), icon: '🍽️' },
    { value: 'breakfast', label: t('nutrition.breakfast'), icon: '🌅' },
    { value: 'lunch', label: t('nutrition.lunch'), icon: '☀️' },
    { value: 'dinner', label: t('nutrition.dinner'), icon: '🌙' },
    { value: 'snack_1', label: t('nutrition.snack1'), icon: '🍎' },
    { value: 'snack_2', label: t('nutrition.snack2'), icon: '🥜' },
    { value: 'pre_workout', label: t('nutrition.preWorkout'), icon: '💪' },
    { value: 'post_workout', label: t('nutrition.postWorkout'), icon: '🔋' }
  ]

  const galpinProtocolTemplates = [
    {
      id: 'galpin-pre-endurance',
      name: 'Pre-Endurance Fuel',
      description: 'Carb-focused meal 1-4 hours before endurance training',
      meal_type: 'pre_workout',
      calories: 400,
      protein: 15,
      carbs: 70,
      fat: 8,
      galpin_protocol: 'Endurance Pre-Training',
      foods: ['Banana', 'Oatmeal', 'Honey', 'Almonds']
    },
    {
      id: 'galpin-post-strength',
      name: 'Post-Strength Recovery',
      description: 'Protein-rich meal within 2 hours post-strength training',
      meal_type: 'post_workout',
      calories: 350,
      protein: 35,
      carbs: 25,
      fat: 12,
      galpin_protocol: 'Strength Recovery',
      foods: ['Chicken Breast', 'Sweet Potato', 'Avocado', 'Spinach']
    },
    {
      id: 'galpin-time-restricted',
      name: 'Time-Restricted Window Opener',
      description: 'Balanced meal to break intermittent fasting window',
      meal_type: 'breakfast',
      calories: 500,
      protein: 30,
      carbs: 35,
      fat: 25,
      galpin_protocol: 'Time-Restricted Eating',
      foods: ['Greek Yogurt', 'Berries', 'Nuts', 'Seeds']
    },
    {
      id: 'galpin-anti-inflammatory',
      name: 'Anti-Inflammatory Bowl',
      description: 'Nutrient-dense meal for recovery and inflammation reduction',
      meal_type: 'dinner',
      calories: 450,
      protein: 25,
      carbs: 30,
      fat: 22,
      galpin_protocol: 'Recovery & Anti-Inflammatory',
      foods: ['Salmon', 'Quinoa', 'Turmeric', 'Leafy Greens', 'Olive Oil']
    }
  ]

  const getMealTypeIcon = (mealType: string | null) => {
    const icons = {
      breakfast: '🌅',
      lunch: '☀️',
      dinner: '🌙',
      snack_1: '🍎',
      snack_2: '🥜',
      pre_workout: '💪',
      post_workout: '🔋'
    }
    return icons[mealType as keyof typeof icons] || '🍽️'
  }

  const useTemplate = async (template: MealTemplate | any) => {
    // Redirect to meal planner with template applied
    const templateData = encodeURIComponent(JSON.stringify(template))
    window.location.href = `/dashboard/nutrition/meal-planner?template=${templateData}`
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
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          {t('nutrition.mealTemplates')}
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          {t('nutrition.mealTemplatesDesc')}
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0 lg:space-x-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('nutrition.searchTemplates')}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>

          {/* Meal Type Filter */}
          <select
            value={selectedMealType}
            onChange={(e) => setSelectedMealType(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            {mealTypeOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.icon} {option.label}
              </option>
            ))}
          </select>

          {/* Public Templates Toggle */}
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={showPublicOnly}
              onChange={(e) => setShowPublicOnly(e.target.checked)}
              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {t('nutrition.publicTemplatesOnly')}
            </span>
          </label>
        </div>
      </div>

      {/* Dr. Galpin's Protocol Templates */}
      <div className="mb-8">
        <div className="flex items-center space-x-2 mb-6">
          <BookOpen className="w-6 h-6 text-purple-500" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            🧬 Dr. Galpin's Protocol Templates
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {galpinProtocolTemplates.map(template => (
            <div
              key={template.id}
              className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-6 rounded-xl shadow-lg border border-purple-200 dark:border-purple-500/30 hover:shadow-xl transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{getMealTypeIcon(template.meal_type)}</span>
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200">
                  Galpin Protocol
                </span>
              </div>
              
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                {template.name}
              </h3>
              
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                {template.description}
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Calories</span>
                  <span className="font-medium text-gray-900 dark:text-white">{template.calories} kcal</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Protein</span>
                  <span className="font-medium text-gray-900 dark:text-white">{template.protein}g</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Carbs</span>
                  <span className="font-medium text-gray-900 dark:text-white">{template.carbs}g</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 dark:text-gray-400">Fat</span>
                  <span className="font-medium text-gray-900 dark:text-white">{template.fat}g</span>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Key Foods:</p>
                <p className="text-xs text-gray-700 dark:text-gray-300">
                  {template.foods.join(', ')}
                </p>
              </div>

              <button
                onClick={() => useTemplate(template)}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:from-purple-700 hover:to-blue-700 transition-all"
              >
                {t('nutrition.useTemplate')}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Community Templates */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Users className="w-6 h-6 text-blue-500" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t('nutrition.communityTemplates')}
            </h2>
          </div>
          <button className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>{t('nutrition.createTemplate')}</span>
          </button>
        </div>

        {templates.length === 0 ? (
          <div className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-12 rounded-xl shadow-lg border border-gray-200 dark:border-white/10 text-center">
            <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {t('nutrition.noTemplatesFound')}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              {t('nutrition.noTemplatesFoundDesc')}
            </p>
            <button className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all">
              {t('nutrition.createFirstTemplate')}
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map(template => (
              <div
                key={template.id}
                className="bg-white dark:bg-gray-800/50 backdrop-blur-sm p-6 rounded-xl shadow-lg border border-gray-200 dark:border-white/10 hover:shadow-xl transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl">{getMealTypeIcon(template.meal_type)}</span>
                  <div className="flex items-center space-x-2">
                    {template.is_public && (
                      <Users className="w-4 h-4 text-green-500" />
                    )}
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                      {template.meal_type || 'General'}
                    </span>
                  </div>
                </div>
                
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  {template.name}
                </h3>
                
                {template.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                    {template.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                  <div className="text-center">
                    <p className="text-gray-500 dark:text-gray-400">Calories</p>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {template.total_calories || 0}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-500 dark:text-gray-400">Protein</p>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {template.total_protein || 0}g
                    </p>
                  </div>
                </div>

                {template.galpin_protocol && (
                  <div className="mb-4 p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-500/30">
                    <p className="text-xs text-purple-700 dark:text-purple-300 font-medium">
                      🧬 {template.galpin_protocol}
                    </p>
                  </div>
                )}

                <div className="flex space-x-2">
                  <button
                    onClick={() => useTemplate(template)}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:from-blue-700 hover:to-purple-700 transition-all"
                  >
                    {t('nutrition.useTemplate')}
                  </button>
                  <button
                    onClick={() => setSelectedTemplate(template)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Template Details Modal */}
      {selectedTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {selectedTemplate.name}
                </h2>
                <button
                  onClick={() => setSelectedTemplate(null)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  ×
                </button>
              </div>
              
              {selectedTemplate.description && (
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  {selectedTemplate.description}
                </p>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Calories</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedTemplate.total_calories || 0}
                  </p>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Protein</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedTemplate.total_protein || 0}g
                  </p>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Carbs</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedTemplate.total_carbs || 0}g
                  </p>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Fat</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {selectedTemplate.total_fat || 0}g
                  </p>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={() => useTemplate(selectedTemplate)}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all"
                >
                  {t('nutrition.useTemplate')}
                </button>
                <button
                  onClick={() => setSelectedTemplate(null)}
                  className="px-6 py-3 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all"
                >
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}