import * as React from "react"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react"

import { cn } from "@/lib/utils"

export interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number
}

export function MagneticButton({
  children,
  className,
  strength = 0.28,
  onMouseMove,
  onMouseLeave,
  ...props
}: MagneticButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)

  const x = useSpring(rawX, { stiffness: 260, damping: 18, mass: 0.2 })
  const y = useSpring(rawY, { stiffness: 260, damping: 18, mass: 0.2 })

  function handleMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
    onMouseMove?.(e)
    if (prefersReducedMotion || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * strength
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * strength
    rawX.set(offsetX)
    rawY.set(offsetY)
  }

  function handleMouseLeave(e: React.MouseEvent<HTMLButtonElement>) {
    onMouseLeave?.(e)
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.div style={{ x, y }} className="inline-block">
      <button
        ref={ref}
        type="button"
        data-slot="magnetic-button"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full border border-brand/40 bg-brand px-6 py-2.5 text-sm font-medium text-white shadow-[0_10px_30px_-10px_var(--brand)] transition-transform duration-150 hover:brightness-110 active:scale-[0.97] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
      </button>
    </motion.div>
  )
}
