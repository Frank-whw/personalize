import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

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