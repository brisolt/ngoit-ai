'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react'
import AuthLayout from '@/components/AuthLayout'
import { motion } from 'framer-motion'

export default function OnboardingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(3)

  useEffect(() => {
    // Auto-redirect to dashboard after countdown
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1)
      }, 1000)
      return () => clearTimeout(timer)
    } else {
      router.push('/dashboard')
    }
  }, [countdown, router])

  const handleContinue = () => {
    setLoading(true)
    router.push('/dashboard')
  }

  return (
    <AuthLayout
      title="Welcome to NgoIt!"
      subtitle="Your account has been successfully verified"
    >
      <div className="flex flex-col items-center text-center space-y-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 260,
            damping: 20,
            delay: 0.2
          }}
          className="relative"
        >
          <div className="absolute inset-0 bg-green-500/20 blur-xl rounded-full animate-pulse-slow" />
          <div className="relative bg-green-500/10 p-4 rounded-full border border-green-500/20">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
          </div>

          {/* Confetti/Sparkles */}
          <motion.div
            animate={{
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute -top-2 -right-2"
          >
            <Sparkles className="h-6 w-6 text-amber-400" />
          </motion.div>
        </motion.div>

        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-white">You're all set!</h3>
          <p className="text-white/60">
            Thank you for confirming your email address. Your account has been fully activated and you can now access all features.
          </p>
        </div>

        <div className="w-full bg-white/5 rounded-lg p-4 border border-white/10">
          <p className="text-sm text-white/50">
            Redirecting to dashboard in <span className="text-amber-400 font-bold text-lg mx-1">{countdown}</span> seconds...
          </p>

          {/* Progress bar */}
          <div className="mt-3 h-1 w-full bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: 3, ease: "linear" }}
              className="h-full bg-amber-500"
            />
          </div>
        </div>

        <Button
          className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white border-0 h-11"
          onClick={handleContinue}
          disabled={loading}
        >
          {loading ? 'Redirecting...' : (
            <>
              Continue to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </AuthLayout>
  )
}