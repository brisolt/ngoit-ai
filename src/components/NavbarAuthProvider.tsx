import React, { useState, useEffect } from 'react';
import AuthNavbar from './AuthNavbar';
import PublicNavbar from './PublicNavbar';

interface NavbarAuthProviderProps {
  isLoggedIn?: boolean;
}

const NavbarAuthProvider: React.FC<NavbarAuthProviderProps> = ({ isLoggedIn }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // If isLoggedIn prop is provided, use that value directly
    if (isLoggedIn !== undefined) {
      setIsAuthenticated(isLoggedIn);
      setIsLoading(false);
      return;
    }

    // Otherwise check authentication status from API
    const checkAuthStatus = async () => {
      try {
        setIsLoading(true);
        // Call the auth session API to check if user is logged in
        const response = await fetch('/api/auth/session');
        const data = await response.json();
        
        // If we have a user, they're authenticated
        setIsAuthenticated(!!data?.user);
      } catch (error) {
        console.error('Failed to check authentication status:', error);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, [isLoggedIn]);

  // Show appropriate navbar based on auth status
  return (
    <>
      {isLoading ? (
        // Empty placeholder with same height during loading to prevent layout shift
        <div className="h-16" />
      ) : isAuthenticated ? (
        <AuthNavbar />
      ) : (
        <PublicNavbar />
      )}
    </>
  );
};

export default NavbarAuthProvider; 