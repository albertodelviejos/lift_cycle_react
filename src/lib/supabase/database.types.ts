// Hand-written from the Flutter repo's SQL (lib/supabase/supabase_tables.sql and migrations/).
// The repo's generated database.types.ts is outdated, and production is never queried to
// regenerate this. Keep it in step with docs/PLAN.md section 6 when the backend changes.
// `nutrition_scan_usage` is left out on purpose: the app has no access to it.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** Database values for meals. The UI shows Breakfast, Lunch, Dinner and Snacks. */
export type MealName = 'Desayuno' | 'Comida' | 'Cena' | 'Snacks';
/** Database values for units. The UI shows `porción` as "serving". */
export type NutritionUnit = 'g' | 'ml' | 'porción';
export type NutritionEntrySource = 'manual' | 'photo_ai' | 'label_ai' | 'catalog' | 'chat_ai';
export type BodyMetricSource = 'manual' | 'apple_health';
export type ActivityFactor = 1.2 | 1.4 | 1.6 | 1.8;

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          name: string;
          email: string;
          use_kg: boolean;
          sex: string | null;
          birth_date: string | null;
          height_cm: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          use_kg?: boolean;
          sex?: string | null;
          birth_date?: string | null;
          height_cm?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          use_kg?: boolean;
          sex?: string | null;
          birth_date?: string | null;
          height_cm?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          muscle_group: string;
          equipment: string | null;
          video_url: string | null;
          last_set_intensity_technique: string | null;
          warmup_sets: number | null;
          working_sets: number | null;
          reps_min: number | null;
          reps_max: number | null;
          early_set_rpe: number | null;
          last_set_rpe: number | null;
          rest_seconds: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          muscle_group: string;
          equipment?: string | null;
          video_url?: string | null;
          last_set_intensity_technique?: string | null;
          warmup_sets?: number | null;
          working_sets?: number | null;
          reps_min?: number | null;
          reps_max?: number | null;
          early_set_rpe?: number | null;
          last_set_rpe?: number | null;
          rest_seconds?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          muscle_group?: string;
          equipment?: string | null;
          video_url?: string | null;
          last_set_intensity_technique?: string | null;
          warmup_sets?: number | null;
          working_sets?: number | null;
          reps_min?: number | null;
          reps_max?: number | null;
          early_set_rpe?: number | null;
          last_set_rpe?: number | null;
          rest_seconds?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      programs: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          session_type_ids: string[];
          max_cycles: number | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          session_type_ids?: string[];
          max_cycles?: number | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          session_type_ids?: string[];
          max_cycles?: number | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      session_types: {
        Row: {
          id: string;
          user_id: string;
          program_id: string;
          name: string;
          label: string;
          exercise_ids: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          program_id: string;
          name: string;
          label: string;
          exercise_ids?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          program_id?: string;
          name?: string;
          label?: string;
          exercise_ids?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'session_types_program_id_fkey';
            columns: ['program_id'];
            isOneToOne: false;
            referencedRelation: 'programs';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_logs: {
        Row: {
          id: string;
          user_id: string;
          session_type_id: string;
          program_id: string;
          start_time: string;
          end_time: string | null;
          notes: string | null;
          is_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_type_id: string;
          program_id: string;
          start_time: string;
          end_time?: string | null;
          notes?: string | null;
          is_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_type_id?: string;
          program_id?: string;
          start_time?: string;
          end_time?: string | null;
          notes?: string | null;
          is_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workout_logs_session_type_id_fkey';
            columns: ['session_type_id'];
            isOneToOne: false;
            referencedRelation: 'session_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_logs_program_id_fkey';
            columns: ['program_id'];
            isOneToOne: false;
            referencedRelation: 'programs';
            referencedColumns: ['id'];
          },
        ];
      };
      set_logs: {
        Row: {
          id: string;
          workout_log_id: string;
          exercise_id: string;
          set_number: number;
          weight: number;
          reps: number;
          rpe: number | null;
          rest_seconds: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workout_log_id: string;
          exercise_id: string;
          set_number: number;
          weight: number;
          reps: number;
          rpe?: number | null;
          rest_seconds?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workout_log_id?: string;
          exercise_id?: string;
          set_number?: number;
          weight?: number;
          reps?: number;
          rpe?: number | null;
          rest_seconds?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'set_logs_workout_log_id_fkey';
            columns: ['workout_log_id'];
            isOneToOne: false;
            referencedRelation: 'workout_logs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'set_logs_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      body_metrics: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          weight: number | null;
          body_fat: number | null;
          steps: number | null;
          source: BodyMetricSource;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          weight?: number | null;
          body_fat?: number | null;
          steps?: number | null;
          source?: BodyMetricSource;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          weight?: number | null;
          body_fat?: number | null;
          steps?: number | null;
          source?: BodyMetricSource;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      nutrition_foods: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          unit: NutritionUnit;
          base_quantity: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          unit: NutritionUnit;
          base_quantity: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          unit?: NutritionUnit;
          base_quantity?: number;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      nutrition_entries: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          meal: MealName;
          name: string;
          unit: NutritionUnit;
          quantity: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          source: NutritionEntrySource;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          meal: MealName;
          name: string;
          unit: NutritionUnit;
          quantity: number;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          source?: NutritionEntrySource;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          meal?: MealName;
          name?: string;
          unit?: NutritionUnit;
          quantity?: number;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          source?: NutritionEntrySource;
          created_at?: string;
        };
        Relationships: [];
      };
      nutrition_goals: {
        Row: {
          user_id: string;
          date: string;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
        Insert: {
          user_id: string;
          date: string;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
        };
        Update: {
          user_id?: string;
          date?: string;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
        };
        Relationships: [];
      };
      nutrition_days: {
        Row: {
          user_id: string;
          date: string;
          is_complete: boolean;
        };
        Insert: {
          user_id: string;
          date: string;
          is_complete?: boolean;
        };
        Update: {
          user_id?: string;
          date?: string;
          is_complete?: boolean;
        };
        Relationships: [];
      };
      nutrition_recipes: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          servings: number;
          cooked_weight: number | null;
          instructions: string;
          ingredients: Json;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          servings: number;
          cooked_weight?: number | null;
          instructions?: string;
          ingredients: Json;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          servings?: number;
          cooked_weight?: number | null;
          instructions?: string;
          ingredients?: Json;
        };
        Relationships: [];
      };
      nutrition_plans: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          meal: MealName;
          name: string;
          servings: number;
          ingredients: Json;
          instructions: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          meal: MealName;
          name: string;
          servings: number;
          ingredients: Json;
          instructions?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          date?: string;
          meal?: MealName;
          name?: string;
          servings?: number;
          ingredients?: Json;
          instructions?: string;
        };
        Relationships: [];
      };
      nutrition_shopping: {
        Row: {
          user_id: string;
          week: string;
          item_key: string;
          checked: boolean;
          manual_name: string | null;
        };
        Insert: {
          user_id: string;
          week: string;
          item_key: string;
          checked?: boolean;
          manual_name?: string | null;
        };
        Update: {
          user_id?: string;
          week?: string;
          item_key?: string;
          checked?: boolean;
          manual_name?: string | null;
        };
        Relationships: [];
      };
      nutrition_coaching: {
        Row: {
          user_id: string;
          target_weight_kg: number;
          weekly_rate_kg: number;
          eligible: boolean;
          automatic: boolean;
          activity_factor: ActivityFactor;
          calculated_on: string | null;
          calculation: Json;
        };
        Insert: {
          user_id: string;
          target_weight_kg: number;
          weekly_rate_kg: number;
          eligible?: boolean;
          automatic?: boolean;
          activity_factor?: ActivityFactor;
          calculated_on?: string | null;
          calculation?: Json;
        };
        Update: {
          user_id?: string;
          target_weight_kg?: number;
          weekly_rate_kg?: number;
          eligible?: boolean;
          automatic?: boolean;
          activity_factor?: ActivityFactor;
          calculated_on?: string | null;
          calculation?: Json;
        };
        Relationships: [];
      };
      nutrition_reviews: {
        Row: {
          user_id: string;
          date: string;
          expenditure: number;
          nutrients: Json;
        };
        Insert: {
          user_id: string;
          date: string;
          expenditure: number;
          nutrients: Json;
        };
        Update: {
          user_id?: string;
          date?: string;
          expenditure?: number;
          nutrients?: Json;
        };
        Relationships: [];
      };
      nutrition_health_energy: {
        Row: {
          user_id: string;
          date: string;
          basal: number | null;
          active: number | null;
          coverage: number;
        };
        Insert: {
          user_id: string;
          date: string;
          basal?: number | null;
          active?: number | null;
          coverage: number;
        };
        Update: {
          user_id?: string;
          date?: string;
          basal?: number | null;
          active?: number | null;
          coverage?: number;
        };
        Relationships: [];
      };
      nutrition_diet_profiles: {
        Row: {
          user_id: string;
          preferences: Json;
        };
        Insert: {
          user_id: string;
          preferences?: Json;
        };
        Update: {
          user_id?: string;
          preferences?: Json;
        };
        Relationships: [];
      };
      nutrition_diet_threads: {
        Row: {
          user_id: string;
          week: string;
          revision: number;
          messages: Json;
          proposal: Json | null;
          proposal_id: string | null;
          applied_id: string | null;
          last_request: string | null;
          base_fingerprint: string | null;
        };
        Insert: {
          user_id: string;
          week: string;
          revision?: number;
          messages?: Json;
          proposal?: Json | null;
          proposal_id?: string | null;
          applied_id?: string | null;
          last_request?: string | null;
          base_fingerprint?: string | null;
        };
        Update: {
          user_id?: string;
          week?: string;
          revision?: number;
          messages?: Json;
          proposal?: Json | null;
          proposal_id?: string | null;
          applied_id?: string | null;
          last_request?: string | null;
          base_fingerprint?: string | null;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      seed_starter_training: { Args: never; Returns: boolean };
      save_workout: {
        Args: {
          p_workout_id: string;
          p_session_type_id: string;
          p_program_id: string;
          p_start: string;
          p_end: string;
          p_sets: Json;
          p_use_kg: boolean;
        };
        Returns: undefined;
      };
      change_weight_units: { Args: { p_use_kg: boolean }; Returns: Json };
      delete_user: { Args: never; Returns: undefined };
      copy_nutrition_week: { Args: { p_source: string; p_target: string }; Returns: undefined };
      accept_nutrition_review: {
        Args: { p_date: string; p_nutrients: Json; p_expenditure: number };
        Returns: undefined;
      };
      save_nutrition_target: {
        Args: {
          p_date: string;
          p_target: number;
          p_rate: number;
          p_activity: number;
          p_nutrients: Json;
          p_calculation: Json;
          p_configure?: boolean;
        };
        Returns: undefined;
      };
      diet_context: { Args: { p_week: string }; Returns: Json };
      apply_diet_proposal: {
        Args: { p_week: string; p_proposal: string; p_today: string };
        Returns: undefined;
      };
      discard_diet_proposal: { Args: { p_week: string; p_proposal: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
