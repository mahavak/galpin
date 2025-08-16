export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          sport_type: string | null
          experience_level: 'beginner' | 'intermediate' | 'advanced' | 'professional' | null
          birth_date: string | null
          height_cm: number | null
          weight_kg: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          sport_type?: string | null
          experience_level?: 'beginner' | 'intermediate' | 'advanced' | 'professional' | null
          birth_date?: string | null
          height_cm?: number | null
          weight_kg?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          sport_type?: string | null
          experience_level?: 'beginner' | 'intermediate' | 'advanced' | 'professional' | null
          birth_date?: string | null
          height_cm?: number | null
          weight_kg?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      training_sessions: {
        Row: {
          id: string
          user_id: string
          session_date: string
          session_time: string | null
          type: 'strength' | 'endurance' | 'mixed' | 'recovery' | null
          duration_minutes: number | null
          intensity_level: number | null
          fasted_state: boolean
          pre_workout_meal: string | null
          post_workout_meal: string | null
          muscle_groups: string[] | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          session_date: string
          session_time?: string | null
          type?: 'strength' | 'endurance' | 'mixed' | 'recovery' | null
          duration_minutes?: number | null
          intensity_level?: number | null
          fasted_state?: boolean
          pre_workout_meal?: string | null
          post_workout_meal?: string | null
          muscle_groups?: string[] | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          session_date?: string
          session_time?: string | null
          type?: 'strength' | 'endurance' | 'mixed' | 'recovery' | null
          duration_minutes?: number | null
          intensity_level?: number | null
          fasted_state?: boolean
          pre_workout_meal?: string | null
          post_workout_meal?: string | null
          muscle_groups?: string[] | null
          notes?: string | null
          created_at?: string
        }
      }
      sleep_records: {
        Row: {
          id: string
          user_id: string
          sleep_date: string
          bedtime: string | null
          wake_time: string | null
          duration_hours: number | null
          quality_score: number | null
          room_temp_celsius: number | null
          co2_level: number | null
          deep_sleep_hours: number | null
          rem_sleep_hours: number | null
          awakenings: number | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          sleep_date: string
          bedtime?: string | null
          wake_time?: string | null
          duration_hours?: number | null
          quality_score?: number | null
          room_temp_celsius?: number | null
          co2_level?: number | null
          deep_sleep_hours?: number | null
          rem_sleep_hours?: number | null
          awakenings?: number | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          sleep_date?: string
          bedtime?: string | null
          wake_time?: string | null
          duration_hours?: number | null
          quality_score?: number | null
          room_temp_celsius?: number | null
          co2_level?: number | null
          deep_sleep_hours?: number | null
          rem_sleep_hours?: number | null
          awakenings?: number | null
          notes?: string | null
          created_at?: string
        }
      }
      supplements: {
        Row: {
          id: string
          name: string
          category: 'protein' | 'vitamin' | 'mineral' | 'performance' | 'recovery' | 'other' | null
          description: string | null
          default_dosage: string | null
          timing_recommendations: string | null
          notes: string | null
        }
        Insert: {
          id?: string
          name: string
          category?: 'protein' | 'vitamin' | 'mineral' | 'performance' | 'recovery' | 'other' | null
          description?: string | null
          default_dosage?: string | null
          timing_recommendations?: string | null
          notes?: string | null
        }
        Update: {
          id?: string
          name?: string
          category?: 'protein' | 'vitamin' | 'mineral' | 'performance' | 'recovery' | 'other' | null
          description?: string | null
          default_dosage?: string | null
          timing_recommendations?: string | null
          notes?: string | null
        }
      }
      user_supplements: {
        Row: {
          id: string
          user_id: string
          supplement_id: string
          dosage: string | null
          frequency: string | null
          timing: string | null
          start_date: string | null
          end_date: string | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          supplement_id: string
          dosage?: string | null
          frequency?: string | null
          timing?: string | null
          start_date?: string | null
          end_date?: string | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          supplement_id?: string
          dosage?: string | null
          frequency?: string | null
          timing?: string | null
          start_date?: string | null
          end_date?: string | null
          notes?: string | null
          created_at?: string
        }
      }
      foods: {
        Row: {
          id: string
          name: string
          brand: string | null
          category: 'protein' | 'carbohydrate' | 'fat' | 'vegetable' | 'fruit' | 'dairy' | 'grain' | 'nut_seed' | 'beverage' | 'condiment' | 'other' | null
          calories_per_100g: number
          protein_per_100g: number
          carbs_per_100g: number
          fat_per_100g: number
          fiber_per_100g: number | null
          sugar_per_100g: number | null
          sodium_per_100g: number | null
          serving_size_g: number | null
          serving_description: string | null
          created_at: string
          is_verified: boolean
        }
        Insert: {
          id?: string
          name: string
          brand?: string | null
          category?: 'protein' | 'carbohydrate' | 'fat' | 'vegetable' | 'fruit' | 'dairy' | 'grain' | 'nut_seed' | 'beverage' | 'condiment' | 'other' | null
          calories_per_100g: number
          protein_per_100g: number
          carbs_per_100g: number
          fat_per_100g: number
          fiber_per_100g?: number | null
          sugar_per_100g?: number | null
          sodium_per_100g?: number | null
          serving_size_g?: number | null
          serving_description?: string | null
          created_at?: string
          is_verified?: boolean
        }
        Update: {
          id?: string
          name?: string
          brand?: string | null
          category?: 'protein' | 'carbohydrate' | 'fat' | 'vegetable' | 'fruit' | 'dairy' | 'grain' | 'nut_seed' | 'beverage' | 'condiment' | 'other' | null
          calories_per_100g?: number
          protein_per_100g?: number
          carbs_per_100g?: number
          fat_per_100g?: number
          fiber_per_100g?: number | null
          sugar_per_100g?: number | null
          sodium_per_100g?: number | null
          serving_size_g?: number | null
          serving_description?: string | null
          created_at?: string
          is_verified?: boolean
        }
      }
      meals: {
        Row: {
          id: string
          user_id: string
          date: string
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout' | null
          name: string | null
          total_calories: number | null
          total_protein: number | null
          total_carbs: number | null
          total_fat: number | null
          total_fiber: number | null
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date: string
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout' | null
          name?: string | null
          total_calories?: number | null
          total_protein?: number | null
          total_carbs?: number | null
          total_fat?: number | null
          total_fiber?: number | null
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout' | null
          name?: string | null
          total_calories?: number | null
          total_protein?: number | null
          total_carbs?: number | null
          total_fat?: number | null
          total_fiber?: number | null
          notes?: string | null
          created_at?: string
        }
      }
      meal_foods: {
        Row: {
          id: string
          meal_id: string
          food_id: string
          quantity_g: number
          calories: number
          protein: number
          carbs: number
          fat: number
          fiber: number | null
          created_at: string
        }
        Insert: {
          id?: string
          meal_id: string
          food_id: string
          quantity_g: number
          calories: number
          protein: number
          carbs: number
          fat: number
          fiber?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          meal_id?: string
          food_id?: string
          quantity_g?: number
          calories?: number
          protein?: number
          carbs?: number
          fat?: number
          fiber?: number | null
          created_at?: string
        }
      }
      nutrition_goals: {
        Row: {
          id: string
          user_id: string
          daily_calories: number | null
          daily_protein: number | null
          daily_carbs: number | null
          daily_fat: number | null
          daily_fiber: number | null
          protein_per_kg: number | null
          carb_timing_strategy: 'balanced' | 'pre_workout' | 'post_workout' | 'time_restricted' | null
          diet_type: 'standard' | 'low_carb' | 'keto' | 'paleo' | 'vegetarian' | 'vegan' | 'intermittent_fasting' | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          daily_calories?: number | null
          daily_protein?: number | null
          daily_carbs?: number | null
          daily_fat?: number | null
          daily_fiber?: number | null
          protein_per_kg?: number | null
          carb_timing_strategy?: 'balanced' | 'pre_workout' | 'post_workout' | 'time_restricted' | null
          diet_type?: 'standard' | 'low_carb' | 'keto' | 'paleo' | 'vegetarian' | 'vegan' | 'intermittent_fasting' | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          daily_calories?: number | null
          daily_protein?: number | null
          daily_carbs?: number | null
          daily_fat?: number | null
          daily_fiber?: number | null
          protein_per_kg?: number | null
          carb_timing_strategy?: 'balanced' | 'pre_workout' | 'post_workout' | 'time_restricted' | null
          diet_type?: 'standard' | 'low_carb' | 'keto' | 'paleo' | 'vegetarian' | 'vegan' | 'intermittent_fasting' | null
          created_at?: string
          updated_at?: string
        }
      }
      meal_templates: {
        Row: {
          id: string
          user_id: string | null
          name: string
          description: string | null
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout' | null
          is_public: boolean
          total_calories: number | null
          total_protein: number | null
          total_carbs: number | null
          total_fat: number | null
          created_at: string
          galpin_protocol: string | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          description?: string | null
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout' | null
          is_public?: boolean
          total_calories?: number | null
          total_protein?: number | null
          total_carbs?: number | null
          total_fat?: number | null
          created_at?: string
          galpin_protocol?: string | null
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          description?: string | null
          meal_type?: 'breakfast' | 'lunch' | 'dinner' | 'snack_1' | 'snack_2' | 'pre_workout' | 'post_workout' | null
          is_public?: boolean
          total_calories?: number | null
          total_protein?: number | null
          total_carbs?: number | null
          total_fat?: number | null
          created_at?: string
          galpin_protocol?: string | null
        }
      }
      meal_template_foods: {
        Row: {
          id: string
          template_id: string
          food_id: string
          quantity_g: number
          calories: number
          protein: number
          carbs: number
          fat: number
          created_at: string
        }
        Insert: {
          id?: string
          template_id: string
          food_id: string
          quantity_g: number
          calories: number
          protein: number
          carbs: number
          fat: number
          created_at?: string
        }
        Update: {
          id?: string
          template_id?: string
          food_id?: string
          quantity_g?: number
          calories?: number
          protein?: number
          carbs?: number
          fat?: number
          created_at?: string
        }
      }
    }
  }
}