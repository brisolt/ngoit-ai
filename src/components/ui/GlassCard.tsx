'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { motion, HTMLMotionProps } from 'framer-motion';

interface GlassCardProps extends HTMLMotionProps<'div'> {
    children: React.ReactNode;
    className?: string;
    hoverEffect?: boolean;
    gradient?: 'none' | 'blue' | 'purple' | 'orange' | 'mixed';
}

const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
    ({ children, className, hoverEffect = true, gradient = 'none', ...props }, ref) => {
        const gradientStyles = {
            none: '',
            blue: 'bg-gradient-to-br from-blue-500/10 to-transparent',
            purple: 'bg-gradient-to-br from-purple-500/10 to-transparent',
            orange: 'bg-gradient-to-br from-orange-500/10 to-transparent',
            mixed: 'bg-gradient-to-br from-blue-500/10 via-purple-500/5 to-orange-500/10',
        };

        return (
            <motion.div
                ref={ref}
                className={cn(
                    'relative overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-md',
                    'shadow-[0_8px_32px_0_rgba(0,0,0,0.36)]',
                    hoverEffect && 'transition-all duration-300 hover:border-white/20 hover:bg-white/10 hover:shadow-[0_8px_32px_0_rgba(31,38,135,0.37)] hover:-translate-y-1',
                    gradientStyles[gradient],
                    className
                )}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                {...props}
            >
                {/* Noise texture overlay for premium feel */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('/noise.png')] bg-repeat mix-blend-overlay"></div>

                {/* Content */}
                <div className="relative z-10 h-full">
                    {children}
                </div>
            </motion.div>
        );
    }
);

GlassCard.displayName = 'GlassCard';

export { GlassCard };
