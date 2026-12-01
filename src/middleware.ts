import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match only admin and auth routes where user sessions are required.
     * Keeps public routes lightning-fast without blocking on remote auth API round-trips.
     */
    '/admin/:path*',
    '/login',
    '/auth/:path*',
  ],
}

