import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false
  }
})

// Test connection function
export const testSupabaseConnection = async () => {
  try {
    const { data, error } = await supabase
      .from('access_codes')
      .select('count')
      .limit(1)
    
    if (error) {
      console.error('Supabase connection test failed:', error)
      return { success: false, error: error.message }
    }
    
    console.log('Supabase connection test successful')
    return { success: true, data }
  } catch (err) {
    console.error('Supabase connection test error:', err)
    return { success: false, error: String(err) }
  }
}

// Export types (keeping existing ones)
export type Database = {
  public: {
    Tables: {
      access_codes: {
        Row: {
          id: string
          code: string
          role: 'main_admin' | 'admin' | 'moderator' | 'editor' | 'client'
          assigned_to_email: string | null
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          code: string
          role: 'main_admin' | 'admin' | 'moderator' | 'editor' | 'client'
          assigned_to_email?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          code?: string
          role?: 'main_admin' | 'admin' | 'moderator' | 'editor' | 'client'
          assigned_to_email?: string | null
          active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      groups: {
        Row: {
          group_id: string
          group_name: string
          description: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          group_id?: string
          group_name: string
          description?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          group_id?: string
          group_name?: string
          description?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      clients: {
        Row: {
          client_id: string
          client_name: string
          client_email: string | null
          group_id: string | null
          access_code: string | null
          active: boolean
          last_login: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          client_id?: string
          client_name: string
          client_email?: string | null
          group_id?: string | null
          access_code?: string | null
          active?: boolean
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_name?: string
          client_email?: string | null
          group_id?: string | null
          access_code?: string | null
          active?: boolean
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      videos: {
        Row: {
          video_id: string
          name: string
          description: string | null
          group_id: string | null
          iframe_link: string
          thumbnail_url: string | null
          duration_seconds: number
          expiration_date: string | null
          editor_id: string | null
          added_by: string | null
          status: string
          view_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          video_id?: string
          name: string
          description?: string | null
          group_id?: string | null
          iframe_link: string
          thumbnail_url?: string | null
          duration_seconds?: number
          expiration_date?: string | null
          editor_id?: string | null
          added_by?: string | null
          status?: string
          view_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          video_id?: string
          name?: string
          description?: string | null
          group_id?: string | null
          iframe_link?: string
          thumbnail_url?: string | null
          duration_seconds?: number
          expiration_date?: string | null
          editor_id?: string | null
          added_by?: string | null
          status?: string
          view_count?: number
          created_at?: string
          updated_at?: string
        }
      }
      feedback: {
        Row: {
          feedback_id: string
          video_id: string | null
          client_id: string | null
          timestamp_seconds: number
          comment: string
          status: string
          priority: string
          created_at: string
          updated_at: string
        }
        Insert: {
          feedback_id?: string
          video_id?: string | null
          client_id?: string | null
          timestamp_seconds: number
          comment: string
          status?: string
          priority?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          feedback_id?: string
          video_id?: string | null
          client_id?: string | null
          timestamp_seconds?: number
          comment?: string
          status?: string
          priority?: string
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
