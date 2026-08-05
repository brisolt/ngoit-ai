'use client';

import { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

export default function PublicLayoutWrapper({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isDashboard = pathname?.startsWith('/dashboard');
    const isAuthOrOffline = pathname === '/offline' ||
        pathname === '/login' ||
        pathname === '/signup' ||
        pathname === '/reset-password' ||
        pathname === '/onboarding' ||
        pathname === '/confirm-email' ||
        pathname === '/subscribe';

    if (isDashboard || isAuthOrOffline) {
        return <>{children}</>;
    }

    return (
        <>
            <Suspense>
                <Navbar />
            </Suspense>
            <main className="flex-grow">
                {children}
            </main>
            <Footer />
        </>
    );
}
