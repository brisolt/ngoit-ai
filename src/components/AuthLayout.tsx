'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';

interface AuthLayoutProps {
    children: React.ReactNode;
    title: string;
    subtitle: React.ReactNode;
    showSocialAuth?: boolean;
}

export default function AuthLayout({ children, title, subtitle, showSocialAuth = false }: AuthLayoutProps) {
    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden bg-[#0A0A0A] text-white selection:bg-amber-500/30">
            {/* Background Gradients */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-amber-500/10 blur-[120px] animate-pulse-slow" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-orange-500/10 blur-[120px] animate-pulse-slow delay-1000" />
            </div>

            {/* Grid Pattern Overlay */}
            <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-[0.03] -z-10" />

            <div className="w-full max-w-md px-4 sm:px-0 z-10">
                {/* Logo & Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col items-center mb-8"
                >
                    <Link href="/" className="flex items-center gap-2 mb-6 group">
                        <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400/20 to-orange-400/20 border border-amber-500/20 group-hover:border-amber-500/40 transition-all duration-300 shadow-lg shadow-amber-500/5">
                            <BookOpen className="w-6 h-6 text-amber-400" />
                        </div>
                        <span className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/80">
                            Ngo<span className="text-amber-400">It</span>
                        </span>
                    </Link>

                    <h1 className="text-3xl font-bold text-center mb-2 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/80">
                        {title}
                    </h1>
                    <p className="text-center text-white/50 text-sm max-w-xs mx-auto">
                        {subtitle}
                    </p>
                </motion.div>

                {/* Main Card */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="relative group"
                >
                    {/* Glow Effect */}
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 rounded-2xl blur opacity-75 group-hover:opacity-100 transition duration-1000" />

                    <div className="relative bg-[#121212]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
                        {children}
                    </div>
                </motion.div>

                {/* Footer Links */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="mt-8 text-center text-xs text-white/30"
                >
                    <p>
                        By continuing, you agree to our{' '}
                        <Link href="/terms" className="text-white/50 hover:text-amber-400 transition-colors">Terms of Service</Link>
                        {' '}and{' '}
                        <Link href="/privacy" className="text-white/50 hover:text-amber-400 transition-colors">Privacy Policy</Link>
                    </p>
                </motion.div>
            </div>
        </div>
    );
}
