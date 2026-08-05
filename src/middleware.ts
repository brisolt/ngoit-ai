import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient({ req, res })
  
  // Redirect any counselor routes to dashboard since the feature is not implemented yet
  if (req.nextUrl.pathname.startsWith('/dashboard/counselor')) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }
  
  // Return 404 for counselor API routes
  if (req.nextUrl.pathname.startsWith('/api/counselor-data')) {
    return NextResponse.json(
      { error: 'Not Found' },
      { status: 404 }
    )
  }
  
  // Check auth session
  const { data: { session } } = await supabase.auth.getSession()
  
  // URLs that require authentication
  const authRequiredPaths = [
    '/dashboard',
    '/api/flashcard-decks',
    '/api/smart-notes',
    '/api/summarize',
    '/api/quiz',
    '/flashcards/study',
    '/flashcards/edit',
    '/quizzes/take',
    '/quizzes/edit',
    '/planner',
    '/settings',
    '/subscribe/success'
  ]
  
  // Authentication pages that should redirect to dashboard if already logged in
  const authPages = ['/login', '/signup']
  
  // Public pages that don't require authentication and shouldn't redirect
  const publicPages = ['/confirm-email', '/onboarding']
  
  // Check if the current path requires authentication
  const requiresAuth = authRequiredPaths.some(path => 
    req.nextUrl.pathname.startsWith(path)
  )
  
  // Check if current path is an auth page
  const isAuthPage = authPages.some(path =>
    req.nextUrl.pathname === path
  )
  
  // Check if current path is a public page that shouldn't redirect
  const isPublicPage = publicPages.some(path =>
    req.nextUrl.pathname === path
  )
  
  // Special case for API routes that don't require auth
  const publicApiPaths = [
    '/api/auth',
  ]
  
  const isPublicApi = publicApiPaths.some(path => 
    req.nextUrl.pathname.startsWith(path)
  )
  
  // Redirect authenticated users away from login/signup pages to dashboard
  if (isAuthPage && session) {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }
  
  // Allow access to public pages without redirecting
  if (isPublicPage) {
    return res
  }
  
  // If the route requires auth and there's no session, redirect to login
  if (requiresAuth && !session && !isPublicApi) {
    // For API routes, return 401 Unauthorized
    if (req.nextUrl.pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    
    // For dashboard routes, redirect to login
    const redirectUrl = new URL('/login', req.url)
    redirectUrl.searchParams.set('redirect', req.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }
  
  return res
}

// Configure which routes the middleware runs on
export const config = {
  matcher: [
    // Dashboard routes
    '/dashboard/:path*',
    // Study routes
    '/flashcards/:path*',
    '/quizzes/:path*',
    '/planner/:path*',
    '/settings/:path*',
    // API routes
    '/api/:path*',
    // Auth pages for redirection
    '/login',
    '/signup',
    // Public pages for confirmation and onboarding
    '/confirm-email',
    '/onboarding',
    // Exclude Next.js internals
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}