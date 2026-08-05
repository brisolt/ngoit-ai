'use client';

import Link from 'next/link';
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";
import { motion } from 'framer-motion';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-20">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/20 blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/20 blur-[100px] animate-pulse delay-1000" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <GlassCard className="p-8 sm:p-10 text-center">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-purple-500/20 blur-xl rounded-full animate-pulse" />
              <div className="relative bg-purple-500/10 p-4 rounded-full border border-purple-500/20">
                <FileQuestion className="h-12 w-12 text-purple-400" />
              </div>
            </div>
          </div>

          <div className="space-y-2 mb-8">
            <h1 className="text-4xl font-bold text-white">404</h1>
            <p className="text-white/60">
              We couldn't find the page you're looking for.
            </p>
          </div>

          <div className="flex flex-col w-full space-y-3">
            <Link href="/" className="w-full">
              <GradientButton className="w-full shadow-lg shadow-purple-500/20">
                <Home className="mr-2 h-4 w-4" /> Return Home
              </GradientButton>
            </Link>

            <Link href="/dashboard" className="w-full">
              <GradientButton variant="outline" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
              </GradientButton>
            </Link>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}