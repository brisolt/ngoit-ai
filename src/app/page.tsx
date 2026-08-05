'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, Brain, Sparkles, BookOpen, Clock, Trophy, Target } from 'lucide-react';
import { GradientButton } from '@/components/ui/GradientButton';
import { GlassCard } from '@/components/ui/GlassCard';

export default function Home() {
  return (
    <div className="relative min-h-screen">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/20 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[120px] animate-pulse delay-1000" />
        <div className="absolute top-[40%] left-[30%] w-[30%] h-[30%] rounded-full bg-orange-500/10 blur-[100px] animate-pulse delay-2000" />
      </div>

      {/* Hero Section */}
      <section className="relative z-10 pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-block mb-8"
            >
              <span className="py-2 px-4 rounded-full bg-white/5 border border-white/10 text-sm font-medium text-purple-300 backdrop-blur-sm shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                ✨ The Future of Learning is Here
              </span>
            </motion.div>

            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8 leading-tight">
              Master Any Subject <br />
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-orange-400 bg-clip-text text-transparent animate-gradient-x">
                In Record Time
              </span>
            </h1>

            <p className="text-xl text-white/60 max-w-2xl mx-auto mb-12 leading-relaxed">
              Stop wasting time on ineffective study methods. NgoIt uses advanced AI to create personalized flashcards, quizzes, and study plans that adapt to your unique learning style.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/signup">
                <GradientButton size="lg" className="w-full sm:w-auto shadow-xl shadow-purple-500/20 h-14 px-8 text-lg">
                  Get Started for Free <ArrowRight className="w-5 h-5 ml-2" />
                </GradientButton>
              </Link>
              <Link href="/#features">
                <GradientButton variant="secondary" size="lg" className="w-full sm:w-auto h-14 px-8 text-lg">
                  See How It Works
                </GradientButton>
              </Link>
            </div>
          </motion.div>

          {/* Hero Visual */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-24 relative mx-auto max-w-6xl"
          >
            <div className="relative rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl p-2 shadow-2xl ring-1 ring-white/10">
              <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent rounded-2xl pointer-events-none" />
              <img
                src="/dashboard-preview.png"
                alt="App Dashboard"
                className="rounded-xl w-full h-auto opacity-90 shadow-2xl"
                onError={(e) => {
                  e.currentTarget.src = "https://placehold.co/1200x800/1e1e1e/FFF?text=Dashboard+Preview";
                }}
              />

              {/* Floating Elements */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-10 -right-10 p-4 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl hidden md:block"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-white/40">Daily Streak</p>
                    <p className="text-lg font-bold text-white">12 Days 🔥</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute -bottom-10 -left-10 p-4 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl hidden md:block"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                    <Target className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-white/40">Accuracy</p>
                    <p className="text-lg font-bold text-white">94% 🎯</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bento Grid Features Section */}
      <section id="features" className="relative z-10 py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-5xl font-bold mb-6">
              Everything you need to <br />
              <span className="text-purple-400">excel in your studies</span>
            </h2>
            <p className="text-white/60 max-w-2xl mx-auto text-lg">
              Our AI analyzes your learning patterns to provide the most effective study materials exactly when you need them.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 grid-rows-2 gap-6">
            {/* Large Item 1 */}
            <GlassCard className="md:col-span-2 md:row-span-2 p-10 flex flex-col justify-between relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-blue-500/10 rounded-full blur-[80px] group-hover:bg-blue-500/20 transition-colors duration-500" />

              <div className="relative z-10">
                <div className="w-14 h-14 rounded-xl bg-blue-500/20 flex items-center justify-center mb-8 text-blue-400">
                  <Zap className="w-8 h-8" />
                </div>
                <h3 className="text-3xl font-bold mb-4">Instant Flashcards</h3>
                <p className="text-white/60 text-lg leading-relaxed max-w-md">
                  Upload any PDF, article, or notes and instantly generate comprehensive flashcards. Our AI identifies key concepts and definitions, saving you hours of manual typing.
                </p>
              </div>

              <div className="mt-10 relative rounded-xl border border-white/10 bg-black/20 overflow-hidden h-[200px]">
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white/20 font-mono">AI Processing Visualization</span>
                </div>
              </div>
            </GlassCard>

            {/* Item 2 */}
            <GlassCard className="p-8 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-purple-500/10 rounded-full blur-[50px] group-hover:bg-purple-500/20 transition-colors duration-500" />
              <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-6 text-purple-400">
                <Brain className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Smart Quizzes</h3>
              <p className="text-white/60">
                Adaptive quizzes that focus on your weak spots to maximize retention.
              </p>
            </GlassCard>

            {/* Item 3 */}
            <GlassCard className="p-8 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-orange-500/10 rounded-full blur-[50px] group-hover:bg-orange-500/20 transition-colors duration-500" />
              <div className="w-12 h-12 rounded-lg bg-orange-500/20 flex items-center justify-center mb-6 text-orange-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">AI Tutor</h3>
              <p className="text-white/60">
                24/7 assistance to explain complex topics in simple terms.
              </p>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <GlassCard className="p-8">
              <div className="w-12 h-12 rounded-lg bg-pink-500/20 flex items-center justify-center mb-6 text-pink-400">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Study Plans</h3>
              <p className="text-white/60">
                Custom schedules generated based on your exam dates and goals.
              </p>
            </GlassCard>
            <GlassCard className="p-8">
              <div className="w-12 h-12 rounded-lg bg-green-500/20 flex items-center justify-center mb-6 text-green-400">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3">Spaced Repetition</h3>
              <p className="text-white/60">
                Scientifically proven algorithms to ensure you never forget what you learn.
              </p>
            </GlassCard>
            <GlassCard className="p-8 md:col-span-1 bg-gradient-to-br from-purple-900/40 to-blue-900/40 border-purple-500/30">
              <div className="h-full flex flex-col justify-center items-center text-center">
                <h3 className="text-2xl font-bold mb-4">Start Learning Smarter</h3>
                <Link href="/signup">
                  <GradientButton size="sm">Get Started</GradientButton>
                </Link>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="relative z-10 py-20 border-y border-white/5 bg-white/5 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm font-medium text-white/40 uppercase tracking-wider mb-8">
            Trusted by students from top universities
          </p>
          <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
            {['Harvard', 'Stanford', 'MIT', 'Oxford', 'Cambridge'].map((uni) => (
              <span key={uni} className="text-2xl font-bold text-white/60">{uni}</span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-32 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          <GlassCard gradient="mixed" className="p-12 md:p-20 text-center relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-4xl md:text-6xl font-bold mb-8">
                Ready to transform your grades?
              </h2>
              <p className="text-xl text-white/70 mb-10 max-w-2xl mx-auto">
                Join thousands of students who are learning smarter, not harder. Start your free trial today.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/signup">
                  <GradientButton size="lg" className="text-lg px-10 shadow-2xl shadow-purple-500/30">
                    Start Learning Now
                  </GradientButton>
                </Link>
                <Link href="/subscribe">
                  <GradientButton variant="outline" size="lg" className="text-lg px-10">
                    View Plans
                  </GradientButton>
                </Link>
              </div>
              <p className="mt-6 text-sm text-white/40">
                No credit card required · Free 14-day trial · Cancel anytime
              </p>
            </div>
          </GlassCard>
        </div>
      </section>
    </div>
  );
}