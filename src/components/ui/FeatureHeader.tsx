'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'

interface FeatureHeaderProps {
  icon?: React.ReactNode
  label: string
  delay?: number
}

const FeatureHeader: React.FC<FeatureHeaderProps> = ({ 
  icon, 
  label,
  delay = 0
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="mb-8 inline-block"
    >
      <div className="bg-black/30 backdrop-blur-md rounded-full border border-white/10 px-4 py-2 inline-flex items-center">
        {icon && <span className="mr-2">{icon}</span>}
        <span>{label}</span>
        <ChevronRight className="h-4 w-4 ml-1 text-white/50" />
      </div>
    </motion.div>
  )
}

export default FeatureHeader 