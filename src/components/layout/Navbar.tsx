'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { GradientButton } from '@/components/ui/GradientButton';
import { Menu, X } from 'lucide-react';

const Navbar = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const navLinks = [
        { name: 'Features', href: '#features' },
        { name: 'Pricing', href: '#pricing' },
        { name: 'About', href: '/about' },
    ];

    return (
        <>
            <motion.nav
                className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 px-4 sm:px-6 lg:px-8 py-4"
                initial={{ y: -100 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="mx-auto max-w-7xl rounded-full transition-all duration-300 flex items-center justify-between p-4 pl-6 pr-2 bg-white/5 backdrop-blur-md border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.36)]">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 mr-4">
                        <span className="text-2xl font-bold bg-gradient-to-r from-white via-purple-200 to-white/70 bg-clip-text text-transparent">
                            NgoIt
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center gap-8">
                        <Link href="/#features" className="text-sm font-medium text-white/70 hover:text-white transition-colors">
                            Features
                        </Link>
                        <Link href="/subscribe" className="text-sm font-medium text-white/70 hover:text-white transition-colors">
                            Pricing
                        </Link>
                        <Link href="/about" className="text-sm font-medium text-white/70 hover:text-white transition-colors">
                            About
                        </Link>
                    </div>

                    {/* Auth Buttons */}
                    <div className="hidden md:flex items-center gap-4">
                        <Link href="/login" className="text-sm font-medium text-white hover:text-white/80 transition-colors">
                            Sign in
                        </Link>
                        <Link href="/signup">
                            <GradientButton size="sm" className="shadow-lg shadow-purple-500/20">
                                Sign up
                            </GradientButton>
                        </Link>
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        className="md:hidden text-white p-2"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    >
                        {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </motion.nav>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="fixed inset-0 z-40 bg-black/95 backdrop-blur-xl pt-24 px-6 md:hidden"
                >
                    <div className="flex flex-col gap-6">
                        <Link
                            href="/#features"
                            className="text-lg font-medium text-white/90"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Features
                        </Link>
                        <Link
                            href="/subscribe"
                            className="text-lg font-medium text-white/90"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            Pricing
                        </Link>
                        <Link
                            href="/about"
                            className="text-lg font-medium text-white/90"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            About
                        </Link>
                        <div className="h-px bg-white/10 my-2" />
                        <Link href="/login" className="text-lg font-medium text-white/90" onClick={() => setIsMobileMenuOpen(false)}>
                            Sign in
                        </Link>
                        <Link href="/signup" onClick={() => setIsMobileMenuOpen(false)}>
                            <GradientButton className="w-full justify-center">
                                Sign up
                            </GradientButton>
                        </Link>
                    </div>
                </motion.div>
            )}
        </>
    );
};

export default Navbar;
