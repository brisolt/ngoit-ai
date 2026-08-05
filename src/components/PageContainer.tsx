'use client'

import React from 'react'

interface PageContainerProps {
  children: React.ReactNode
  className?: string
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'
}

/**
 * PageContainer provides consistent padding and max-width for page content.
 * Use this component to wrap the main content of each page for uniform spacing.
 */
export default function PageContainer({
  children,
  className = "",
  maxWidth = 'xl'
}: PageContainerProps) {
  // Map maxWidth prop to actual Tailwind classes
  const maxWidthClasses = {
    'sm': 'max-w-screen-sm',
    'md': 'max-w-screen-md',
    'lg': 'max-w-screen-lg',
    'xl': 'max-w-screen-xl',
    '2xl': 'max-w-screen-2xl',
    'full': 'max-w-full'
  }
  
  return (
    <div className={`container mx-auto px-4 sm:px-6 py-8 md:py-12 ${maxWidthClasses[maxWidth]} ${className}`}>
      {children}
    </div>
  )
} 