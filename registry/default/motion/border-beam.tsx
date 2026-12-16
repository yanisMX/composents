import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

export interface BorderBeamProps {
  className?: string
  duration?: number
  borderWidth?: number
  colorFrom?: string
  colorTo?: string
}

export function BorderBeam({
  className,
  duration = 5,
  borderWidth = 1.5,
  colorFrom = "var(--brand)",
  colorTo = "var(--brand-secondary)",
}: BorderBeamProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      aria-hidden="true"
      data-slot="border-beam"
      style={{ padding: borderWidth }}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] [mask:linear-gradient(#fff_0_0)_content-box,linear-gradient(#fff_0_0)] [mask-composite:exclude]",
        className
      )}
    >
      <motion.div
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={{
          duration,
          ease: "linear",
          repeat: Infinity,
        }}
        style={{
          backgroundImage: `conic-gradient(from 0deg, transparent 0%, transparent 72%, ${colorFrom} 86%, ${colorTo} 95%, transparent 100%)`,
        }}
        className="absolute inset-[-120%]"
      />
    </div>
  )
}
