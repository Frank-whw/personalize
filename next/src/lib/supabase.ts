import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// 创建一个模拟的Supabase客户端，用于开发环境
const createMockSupabaseClient = () => {
  return {
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
      signInWithPassword: async () => ({ data: { user: null }, error: { message: 'Supabase not configured' } }),
      signUp: async () => ({ data: { user: null }, error: { message: 'Supabase not configured' } }),
      signOut: async () => ({ error: null })
    },
    from: (table: string) => ({
      select: () => ({ 
        eq: () => ({ 
          single: async () => ({ data: null, error: { message: 'Supabase not configured' } }),
          order: () => ({ data: [], error: { message: 'Supabase not configured' } })
        }),
        order: () => ({ data: [], error: { message: 'Supabase not configured' } })
      }),
      insert: () => ({ 
        select: () => ({ 
          single: async () => ({ data: null, error: { message: 'Supabase not configured' } })
        })
      }),
      update: () => ({ 
        eq: () => ({ 
          select: () => ({ 
            single: async () => ({ data: null, error: { message: 'Supabase not configured' } })
          })
        })
      }),
      delete: () => ({ 
        eq: async () => ({ data: null, error: { message: 'Supabase not configured' } })
      })
    })
  }
}

// 如果环境变量未配置或配置为demo值，使用模拟客户端
let supabase: any

if (!supabaseUrl || !supabaseAnonKey || 
    supabaseUrl === 'https://demo.supabase.co' || 
    supabaseAnonKey === 'demo-anon-key') {
  console.warn('Supabase not properly configured, using mock client')
  supabase = createMockSupabaseClient()
} else {
  supabase = createClient(supabaseUrl, supabaseAnonKey)
}

export { supabase }

// Database types
export interface User {
  id: string
  email: string
  name: string
  full_name?: string
  bio?: string
  company?: string
  position?: string
  plan: 'free' | 'premium'
  usage_count: number
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  user_id: string
  filename: string
  file_path?: string
  status: 'uploading' | 'processing' | 'completed' | 'failed'
  metadata?: any
  created_at: string
  updated_at: string
}

export interface Page {
  id: string
  document_id: string
  page_number: number
  content?: string
  summary?: string
  created_at: string
}

export interface Persona {
  id: string
  document_id: string
  name: string
  description?: string
  traits?: string[]
  created_at: string
}

export interface GeneratedContent {
  id: string
  user_id: string
  document_id?: string
  persona_id?: string
  prompt: string
  content: string
  type: 'summary' | 'article' | 'social_post' | 'email'
  created_at: string
}

// Auth helpers
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}