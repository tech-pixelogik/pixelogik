'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export async function login(formData: FormData) {
  const supabase = createClient()

  // type-casting here for convenience
  // in practice, you should validate your inputs
  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    // Pass the exact error message from Supabase so we know what went wrong
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/admin', 'layout')
  redirect('/admin')
}

export async function signup(formData: FormData) {
  const supabase = createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { error } = await supabase.auth.signUp(data)

  if (error) {
    redirect('/login?error=Could not sign up user')
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function logout() {
  const supabase = createClient()
  await supabase.auth.signOut()

  // Ensure all auth/session cookies are deleted
  try {
    const cookieStore = cookies()
    cookieStore.getAll().forEach((cookie) => {
      if (cookie.name.startsWith('__session') || cookie.name.startsWith('sb-')) {
        try {
          cookieStore.delete(cookie.name)
        } catch {
          try {
            cookieStore.set(cookie.name, '', { maxAge: 0, path: '/' })
          } catch {}
        }
      }
    })
  } catch {}

  revalidatePath('/', 'layout')
  revalidatePath('/admin', 'layout')
  redirect('/login')
}

export async function signout() {
  return logout()
}
