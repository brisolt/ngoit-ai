'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'

interface PageHeaderProps {
  title: string
  description?: string
  icon?: LucideIcon
  actions?: React.ReactNode
  className?: string
}

/**
 * PageHeader provides consistent styling for page headers.
 * It includes a title, optional description, icon, and action buttons.
 */
export default function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  className = ""
}: PageHeaderProps) {
  return (
    <div className={`mb-8 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          {Icon && (
            <div className="mr-4 p-2 rounded-full bg-[#F5EBE0]">
              <Icon className="h-6 w-6 text-[#D5BDAF]" />
            </div>
          )}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{title}</h1>
            {description && (
              <p className="mt-1 text-sm md:text-base text-gray-600">{description}</p>
            )}
          </div>
        </div>
        
        {actions && (
          <div className="flex items-center space-x-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  )
} 