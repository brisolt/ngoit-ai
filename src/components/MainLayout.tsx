'use client'

import React from 'react'
import NavbarAuthProvider from '@/components/NavbarAuthProvider'

interface MainLayoutProps {
  children: React.ReactNode
  containerClassName?: string
  withoutNavbar?: boolean
}

/**
 * MainLayout provides a consistent layout structure for all pages in the application.
 * It includes the NavbarAuthProvider, a consistent background color, and proper spacing.
 */
export default function MainLayout({
  children,
  containerClassName = "",
  withoutNavbar = false
}: MainLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#EDEDE9]">
      {!withoutNavbar && <NavbarAuthProvider />}
      
      <div className={`flex-grow ${containerClassName}`}>
        {children}
      </div>
      
      {/* Optional footer could be added here */}
    </div>
  )
} 