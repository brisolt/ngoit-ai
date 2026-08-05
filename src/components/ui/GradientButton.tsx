'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GradientButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
    children: React.ReactNode;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const GradientButton = React.forwardRef<HTMLButtonElement, GradientButtonProps>(
    ({ children, variant = 'primary', size = 'md', className, ...props }, ref) => {
        const variants = {
            primary: 'bg-gradient-to-r from-blue-600 via-purple-600 to-orange-600 text-white border-none hover:shadow-[0_0_20px_rgba(124,58,237,0.5)]',
            secondary: 'bg-white/10 text-white border border-white/10 hover:bg-white/20 backdrop-blur-sm',
            outline: 'bg-transparent text-white border border-white/20 hover:border-white/40 hover:bg-white/5',
            ghost: 'bg-transparent text-white/70 hover:text-white hover:bg-white/5',
        };

        const sizes = {
            sm: 'px-4 py-2 text-sm',
            md: 'px-6 py-3 text-base',
            lg: 'px-8 py-4 text-lg font-semibold',
        };

        return (
            <motion.button
                ref={ref}
                className={cn(
                    'relative rounded-full font-medium transition-all duration-300 flex items-center justify-center gap-2',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    variants[variant],
                    sizes[size],
                    className
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                {...props}
            >
                {children}
            </motion.button>
        );
    }
);

GradientButton.displayName = 'GradientButton';

export { GradientButton };
