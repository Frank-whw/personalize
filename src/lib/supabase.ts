import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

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
  role_type: 'customer' | 'kol' | 'expert' | 'influencer'
  personality?: string
  language_style?: string
  attributes?: any
  created_at: string
  updated_at: string
}

export interface Content {
  id: string
  persona_id: string
  content_type: string
  requirement: string
  generated_content: string
  rating?: number
  created_at: string
}