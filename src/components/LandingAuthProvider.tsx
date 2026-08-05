'use client'

import React, { useState, useEffect } from 'react'
import LandingNavbar from './LandingNavbar'

const LandingAuthProvider = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        setIsLoading(true)
        // Call the auth session API to check if user is logged in
        const response = await fetch('/api/auth/session')
        const data = await response.json()
        
        // If we have a user, they're authenticated
        setIsAuthenticated(!!data?.user)
      } catch (error) {
        console.error('Failed to check authentication status:', error)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuthStatus()
  }, [])

  // Return the navbar with authentication status
  return <LandingNavbar isAuthenticated={isAuthenticated} />
}

export default LandingAuthProvider 