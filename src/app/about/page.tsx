'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { GraduationCap, BookOpen, Users, Award, ListChecks, ArrowRight } from 'lucide-react';
import { GradientButton } from '@/components/ui/GradientButton';
import { GlassCard } from '@/components/ui/GlassCard';

export default function AboutPage() {
  const stats = [
    { label: 'Active Students', value: '10,000+', icon: Users },
    { label: 'Flashcards Created', value: '500,000+', icon: ListChecks },
    { label: 'Quizzes Taken', value: '1M+', icon: Award },
  ];

  const features = [
    {
      title: 'Smart Flashcards',
      description: 'AI-powered flashcards that adapt to your learning pace using spaced repetition.',
      icon: BookOpen,
    },
    {
      title: 'Interactive Quizzes',
      description: 'Generate quizzes instantly from your notes or documents to test your knowledge.',
      icon: GraduationCap,
    },
    {
      title: 'AI Study Assistant',
      description: 'Get personalized study plans and answers to your questions 24/7.',
      icon: Award,
    },
  ];

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px] animate-pulse delay-1000" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Hero Section */}
        <div className="text-center mb-20">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold text-white mb-6"
          >
            Revolutionizing How You <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">Learn</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-300 max-w-3xl mx-auto mb-8"
          >
            NgoIt AI combines advanced artificial intelligence with proven learning techniques to help you master any subject faster and more effectively.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Link href="/signup">
              <GradientButton size="lg" className="text-lg px-8">
                Start Learning Now <ArrowRight className="ml-2 h-5 w-5" />
              </GradientButton>
            </Link>
          </motion.div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <GlassCard className="p-8 text-center hover:bg-white/10 transition-colors">
                <div className="inline-flex p-4 rounded-full bg-purple-500/20 mb-4">
                  <stat.icon className="h-8 w-8 text-purple-400" />
                </div>
                <h3 className="text-3xl font-bold text-white mb-2">{stat.value}</h3>
                <p className="text-gray-400">{stat.label}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Mission Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-20">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">Our Mission</h2>
            <p className="text-gray-300 text-lg mb-6 leading-relaxed">
              We believe that quality education should be accessible, engaging, and personalized for everyone. Traditional learning methods often fail to adapt to individual needs, leading to frustration and wasted time.
            </p>
            <p className="text-gray-300 text-lg leading-relaxed">
              Our mission is to empower students and lifelong learners with tools that understand how they learn best. By leveraging AI, we create a study experience that evolves with you, ensuring that every minute spent studying is productive and impactful.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl blur-2xl opacity-20" />
            <GlassCard className="p-8 relative">
              <div className="space-y-6">
                {features.map((feature, index) => (
                  <div key={feature.title} className="flex items-start gap-4">
                    <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                      <feature.icon className="h-6 w-6 text-purple-400" />
                    </div>
                    <div>
                      <h4 className="text-xl font-semibold text-white mb-2">{feature.title}</h4>
                      <p className="text-gray-400">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <GlassCard gradient="blue" className="p-12 max-w-4xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">Ready to Transform Your Learning?</h2>
            <p className="text-xl text-white/80 mb-8">
              Join thousands of students who are already achieving better grades with less stress.
            </p>
            <Link href="/signup">
              <GradientButton size="lg" className="text-lg px-10 shadow-xl shadow-blue-500/20">
                Get Started for Free
              </GradientButton>
            </Link>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}