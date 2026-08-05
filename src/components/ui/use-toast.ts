"use client"

import * as React from "react"

import type {
  ToastActionElement,
  ToastProps,
} from "@/components/ui/toast"

const TOAST_LIMIT = 5
const TOAST_REMOVE_DELAY = 5000

type ToasterToast = ToastProps & {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
}

type ToastOptions = Partial<
  Omit<ToasterToast, "id" | "className" | "children">
>

const toastState = {
  toasts: [] as ToasterToast[],
  listeners: [] as ((toasts: ToasterToast[]) => void)[],
}

// Function to update toasts and notify listeners
function updateToasts(newToasts: ToasterToast[]) {
  toastState.toasts = newToasts
  toastState.listeners.forEach((listener) => listener(newToasts))
}

// Create toast
function toast(options: ToastOptions = {}) {
  const id = Math.random().toString(36).substring(2, 9)
  
  const newToast: ToasterToast = {
    id,
    ...options,
    open: true,
    onOpenChange: (open) => {
      if (!open) dismiss(id)
    },
  }
  
  // Add toast
  updateToasts([newToast, ...toastState.toasts].slice(0, TOAST_LIMIT))
  
  // Set timeout to dismiss toast
  setTimeout(() => {
    dismiss(id)
  }, TOAST_REMOVE_DELAY)
  
  return {
    id,
    dismiss: () => dismiss(id),
    update: (props: ToastOptions) => update(id, props),
  }
}

// Dismiss a toast
function dismiss(toastId?: string) {
  if (toastId) {
    // If toastId is provided, close that specific toast
    updateToasts(
      toastState.toasts.map((t) => 
        t.id === toastId ? { ...t, open: false } : t
      )
    )
    
    // Remove the toast after animation
    setTimeout(() => {
      updateToasts(toastState.toasts.filter((t) => t.id !== toastId))
    }, 300)
  } else {
    // If no toastId provided, close all toasts
    updateToasts(
      toastState.toasts.map((t) => ({ ...t, open: false }))
    )
    
    // Remove all toasts after animation
    setTimeout(() => {
      updateToasts([])
    }, 300)
  }
}

// Update a toast
function update(toastId: string, props: ToastOptions) {
  updateToasts(
    toastState.toasts.map((t) =>
      t.id === toastId ? { ...t, ...props } : t
    )
  )
}

// React hook for consuming toast state
function useToast() {
  const [toasts, setToasts] = React.useState(toastState.toasts)

  React.useEffect(() => {
    // Add listener
    toastState.listeners.push(setToasts)
    
    // Clean up on unmount
    return () => {
      const index = toastState.listeners.indexOf(setToasts)
      if (index > -1) {
        toastState.listeners.splice(index, 1)
      }
    }
  }, [])

  return {
    toasts,
    toast,
    dismiss,
  }
}

export { useToast, toast }
