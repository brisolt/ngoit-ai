import './globals.css'
import { Inter } from 'next/font/google'
import { ThemeProvider } from '@/components/ThemeProvider'
import { Toaster } from '@/components/ui/toaster'
import { Metadata } from 'next'
import { Suspense } from 'react'
import { ServiceWorkerRegistration } from './service-worker-registration'
import ScrollToTop from '@/components/ScrollToTop'
import { cn } from '@/lib/utils'
import PublicLayoutWrapper from '@/components/layout/PublicLayoutWrapper'

// Load only latin subset for performance
const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: {
    default: 'NgoIt - AI-Powered Learning Platform',
    template: '%s | NgoIt'
  },
  description: 'Boost your learning efficiency with AI-powered study tools',
  authors: [{ name: 'NgoIt' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://ngoit.com',
    title: 'NgoIt - AI-Powered Learning Platform',
    description: 'AI-powered learning platform for students',
    siteName: 'NgoIt',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NgoIt - AI-Powered Learning Platform',
    description: 'AI-powered learning platform for students',
    creator: '@ngoit',
  },
  metadataBase: new URL('https://ngoit.com'),
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  generator: 'NgoIt',
  applicationName: 'NgoIt',
  referrer: 'origin-when-cross-origin',
  keywords: ['education', 'flashcards', 'ai learning', 'study', 'quizzes', 'notes'],
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  manifest: '/manifest.json',
  icons: {
    apple: '/apple-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'NgoIt',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className={cn(inter.className, "bg-background text-foreground min-h-screen flex flex-col antialiased selection:bg-purple-500/30")}>
        <ThemeProvider>
          <Suspense>
            <ScrollToTop />
          </Suspense>
          <PublicLayoutWrapper>
            {children}
          </PublicLayoutWrapper>
          <Toaster />
          <Suspense>
            <ServiceWorkerRegistration />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  )
}