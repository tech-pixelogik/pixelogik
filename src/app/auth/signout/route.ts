import { createServerClient } from '@supabase/ssr'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  const redirectUrl = new URL('/login', request.url)
  const response = NextResponse.redirect(redirectUrl, {
    status: 302,
  })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: {
      name: '__session',
    },
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  try {
    await supabase.auth.signOut()
  } catch (err) {
    console.error('Sign out error:', err)
  }

  // Explicitly wipe session and Supabase auth cookies
  request.cookies.getAll().forEach((cookie) => {
    if (cookie.name.startsWith('__session') || cookie.name.startsWith('sb-')) {
      response.cookies.set(cookie.name, '', {
        maxAge: 0,
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      })
    }
  })

  revalidatePath('/', 'layout')
  revalidatePath('/admin', 'layout')
  return response
}

export async function GET(request: NextRequest) {
  return POST(request)
}
