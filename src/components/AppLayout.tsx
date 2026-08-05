'use client'

import React, { useState, useEffect } from 'react'
import AppSidebar from '@/components/AppSidebar'

interface AppLayoutProps {
  children: React.ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Check localStorage for sidebar state on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedState = localStorage.getItem("sidebar-collapsed");
      if (savedState) {
        setIsSidebarCollapsed(savedState === "true");
      }
    }
  }, []);

  // Listen for changes to the sidebar state
  useEffect(() => {
    const handleStorageChange = () => {
      const savedState = localStorage.getItem("sidebar-collapsed");
      if (savedState) {
        setIsSidebarCollapsed(savedState === "true");
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Custom event for direct communication
    const handleSidebarChange = (e: CustomEvent) => {
      setIsSidebarCollapsed(e.detail.isCollapsed);
    };

    window.addEventListener('sidebarStateChange' as any, handleSidebarChange as any);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('sidebarStateChange' as any, handleSidebarChange as any);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-900/20 via-background to-background text-foreground">
      <AppSidebar />
      <div className={`${isSidebarCollapsed ? "pl-[70px]" : "pl-[260px]"} transform transition-all duration-300 ease-in-out`}>
        {children}
      </div>
    </div>
  )
}