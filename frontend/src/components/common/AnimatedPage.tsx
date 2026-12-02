import * as React from 'react'
import { motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'

export function AnimatedPage({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const sweepKey = `${location.pathname}${location.search}${location.hash}`

  return (
    <motion.div
      key={sweepKey}
      initial={{ opacity: 0, y: 10, scale: 0.995 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.7 }}
      className="relative"
    >
      {/* Brief luminous light-sweep on route/page entrance */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 overflow-hidden rounded-2xl"
      >
        <div className="nav-flash-sweep h-full w-full opacity-60" />
      </div>
      {children}
    </motion.div>
  )
}
