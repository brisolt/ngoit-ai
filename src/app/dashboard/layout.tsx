'use client'

import React from 'react'
import AppLayout from '@/components/AppLayout'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AppLayout>
      <main className="container py-6 mx-auto px-4">
        {children}
      </main>
    </AppLayout>
  )
} 