'use client'

import React from 'react'
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const spinnerVariants = cva(
  "animate-spin rounded-full border-solid border-t-transparent",
  {
    variants: {
      size: {
        xs: "h-4 w-4 border-[2px]",
        sm: "h-6 w-6 border-[2px]",
        md: "h-8 w-8 border-[3px]",
        lg: "h-12 w-12 border-[4px]",
        xl: "h-16 w-16 border-[5px]",
      },
      variant: {
        default: "border-white/10 border-t-white",
        primary: "border-amber-300/30 border-t-amber-500",
        secondary: "border-orange-300/30 border-t-orange-500",
        accent: "border-gradient-to-r from-amber-300/30 to-orange-300/30 border-t-gradient-to-r from-amber-500 to-orange-500",
      },
    },
    defaultVariants: {
      size: "md",
      variant: "default",
    },
  }
)

interface LoadingSpinnerProps extends VariantProps<typeof spinnerVariants> {
  className?: string;
  text?: string;
}

const LoadingSpinner = ({ size, variant, className, text }: LoadingSpinnerProps) => {
  return (
    <div className="flex flex-col items-center justify-center">
      <div className={cn(spinnerVariants({ size, variant }), className)} />
      {text && (
        <p className="mt-4 text-sm text-white/70">{text}</p>
      )}
    </div>
  )
}

export default LoadingSpinner 