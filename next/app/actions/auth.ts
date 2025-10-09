'use server'

import { supabase } from '@/lib/supabase'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

export interface AuthResult {
  success: boolean
  message: string
  user?: any
}

/**
 * User Registration Server Action
 */
export async function registerAction(formData: FormData): Promise<AuthResult> {
  try {
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const name = formData.get('name') as string

    if (!email || !password || !name) {
      return {
        success: false,
        message: '请填写所有必填字段'
      }
    }

    // Register user with Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          full_name: name
        }
      }
    })

    if (error) {
      return {
        success: false,
        message: error.message
      }
    }

    if (data.user) {
      // Create user profile in database
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email: data.user.email,
          name,
          full_name: name,
          plan: 'free',
          usage_count: 0
        })

      if (profileError) {
        console.error('Profile creation error:', profileError)
      }
    }

    return {
      success: true,
      message: '注册成功！请检查您的邮箱以验证账户。',
      user: data.user
    }
  } catch (error) {
    console.error('Registration error:', error)
    return {
      success: false,
      message: '注册失败，请稍后重试'
    }
  }
}

/**
 * User Login Server Action
 */
export async function loginAction(formData: FormData): Promise<AuthResult> {
  try {
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    if (!email || !password) {
      return {
        success: false,
        message: '请填写邮箱和密码'
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) {
      return {
        success: false,
        message: error.message
      }
    }

    if (data.session) {
      // Set session cookie
      const cookieStore = await cookies()
      cookieStore.set('supabase-auth-token', data.session.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7 // 7 days
      })
    }

    return {
      success: true,
      message: '登录成功！',
      user: data.user
    }
  } catch (error) {
    console.error('Login error:', error)
    return {
      success: false,
      message: '登录失败，请稍后重试'
    }
  }
}

/**
 * User Logout Server Action
 */
export async function logoutAction(): Promise<AuthResult> {
  try {
    const { error } = await supabase.auth.signOut()

    if (error) {
      return {
        success: false,
        message: error.message
      }
    }

    // Clear session cookie
    const cookieStore = await cookies()
    cookieStore.delete('supabase-auth-token')

    return {
      success: true,
      message: '已成功登出'
    }
  } catch (error) {
    console.error('Logout error:', error)
    return {
      success: false,
      message: '登出失败，请稍后重试'
    }
  }
}

/**
 * Get Current User Server Action
 */
export async function getCurrentUserAction() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    // Get user profile from database
    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single()

    return {
      ...user,
      profile
    }
  } catch (error) {
    console.error('Get user error:', error)
    return null
  }
}

/**
 * Update User Profile Server Action
 */
export async function updateProfileAction(formData: FormData): Promise<AuthResult> {
  try {
    const name = formData.get('name') as string
    const bio = formData.get('bio') as string
    const company = formData.get('company') as string
    const position = formData.get('position') as string

    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return {
        success: false,
        message: '用户未登录'
      }
    }

    const { error } = await supabase
      .from('users')
      .update({
        name,
        full_name: name,
        bio,
        company,
        position,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)

    if (error) {
      return {
        success: false,
        message: error.message
      }
    }

    return {
      success: true,
      message: '个人资料更新成功！'
    }
  } catch (error) {
    console.error('Update profile error:', error)
    return {
      success: false,
      message: '更新失败，请稍后重试'
    }
  }
}