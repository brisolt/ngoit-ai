'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export default function ScrollToTop() {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    useEffect(() => {
        // Only scroll to top if there is no hash in the URL
        // We can't directly check hash in SSR/Next.js easily without window, so we check if window.location.hash is empty
        if (typeof window !== 'undefined' && !window.location.hash) {
            window.scrollTo(0, 0);
        }
    }, [pathname, searchParams]);

    return null;
}
