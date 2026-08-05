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
      flashcard_decks: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          is_public: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          is_public?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          is_public?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      flashcards: {
        Row: {
          id: string
          deck_id: string
          user_id: string
          card_front: string
          card_back: string
          hint: string | null
          position: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          deck_id: string
          user_id: string
          card_front: string
          card_back: string
          hint?: string | null
          position?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          deck_id?: string
          user_id?: string
          card_front?: string
          card_back?: string
          hint?: string | null
          position?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      flashcard_reviews: {
        Row: {
          id: string
          user_id: string
          card_id: string
          is_correct: boolean
          response_time_ms: number | null
          reviewed_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          card_id: string
          is_correct: boolean
          response_time_ms?: number | null
          reviewed_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          card_id?: string
          is_correct?: boolean
          response_time_ms?: number | null
          reviewed_at?: string
          created_at?: string
        }
      }
      flashcard_progress: {
        Row: {
          id: string
          user_id: string
          card_id: string
          next_review_at: string | null
          ease_factor: number
          interval_days: number
          review_count: number
          correct_count: number
          last_review_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          card_id: string
          next_review_at?: string | null
          ease_factor?: number
          interval_days?: number
          review_count?: number
          correct_count?: number
          last_review_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          card_id?: string
          next_review_at?: string | null
          ease_factor?: number
          interval_days?: number
          review_count?: number
          correct_count?: number
          last_review_at?: string
          created_at?: string
          updated_at?: string
        }
      }
      memory_retention_metrics: {
        Row: {
          id: string
          user_id: string
          total_reviews: number
          correct_reviews: number
          retention_rate: number
          last_calculated_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          total_reviews: number
          correct_reviews: number
          retention_rate: number
          last_calculated_at: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          total_reviews?: number
          correct_reviews?: number
          retention_rate?: number
          last_calculated_at?: string
          created_at?: string
          updated_at?: string
        }
      }
      study_streaks: {
        Row: {
          id: string
          user_id: string
          streak_days: number
          max_streak: number
          last_study_date: string
          day_log: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          streak_days: number
          max_streak?: number
          last_study_date: string
          day_log: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          streak_days?: number
          max_streak?: number
          last_study_date?: string
          day_log?: Json
          created_at?: string
          updated_at?: string
        }
      }
      user_activity_logs: {
        Row: {
          id: string
          user_id: string
          activity_type: string
          resource_type: string
          resource_id: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          activity_type: string
          resource_type: string
          resource_id?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          activity_type?: string
          resource_type?: string
          resource_id?: string | null
          metadata?: Json
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_flashcard_stats: {
        Args: {
          user_id_param: string
        }
        Returns: {
          total_cards: number
          mastered_cards: number
          learning_cards: number
        }[]
      }
      get_review_stats_by_deck: {
        Args: {
          user_id_param: string
        }
        Returns: {
          deck_id: string
          total_reviews: number
          correct_reviews: number
          retention_rate: number
        }[]
      }
      get_retention_trend: {
        Args: {
          user_id_param: string
          days_param: number
        }
        Returns: {
          date: string
          retention_rate: number
          review_count: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
} 