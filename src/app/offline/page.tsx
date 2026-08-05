'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { WifiOff, RefreshCw, Home } from "lucide-react";
import AuthLayout from '@/components/AuthLayout';

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    // Check online status on mount
    setIsOnline(navigator.onLine);

    // Add event listeners for online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = () => {
    setIsRetrying(true);
    // Simulate a check or just reload
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  return (
    <AuthLayout
      title="You're Offline"
      subtitle={isOnline ? "Connection restored!" : "Please check your internet connection"}
    >
      <div className="flex flex-col items-center text-center space-y-6">
        <div className="relative">
          <div className="absolute inset-0 bg-amber-500/20 blur-xl rounded-full animate-pulse-slow" />
          <div className="relative bg-amber-500/10 p-4 rounded-full border border-amber-500/20">
            <WifiOff className="h-12 w-12 text-amber-500" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-white/60">
            {isOnline
              ? "Great! You're back online. Refresh the page to continue."
              : "It looks like you've lost your internet connection. We'll keep trying to reconnect."}
          </p>
        </div>

        <div className="flex flex-col w-full space-y-3">
          <Button
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white border-0 h-11"
            onClick={handleRetry}
            disabled={isRetrying}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`} />
            {isRetrying ? 'Checking Connection...' : 'Try Again'}
          </Button>

          <Button
            variant="outline"
            className="w-full border-white/10 text-white hover:bg-white/10 hover:text-white h-11"
            asChild
          >
            <Link href="/">
              <Home className="mr-2 h-4 w-4" /> Return Home
            </Link>
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}