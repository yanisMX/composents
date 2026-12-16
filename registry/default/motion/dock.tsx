import * as React from "react"
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"

import { cn } from "@/lib/utils"

interface DockContextValue {
  mouseX: MotionValue<number>
  magnification: number
  distance: number
}

const DockContext = React.createContext<DockContextValue | null>(null)

export interface DockProps extends React.ComponentProps<"div"> {
  magnification?: number
  distance?: number
}

export function Dock({
  children,
  className,
  magnification = 60,
  distance = 130,
  ...props
}: DockProps) {
  const mouseX = useMotionValue(Infinity)

  return (
    <DockContext.Provider value={{ mouseX, magnification, distance }}>
      <div
        data-slot="dock"
        onMouseMove={(e) => mouseX.set(e.pageX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className={cn(
          "mx-auto flex h-16 w-max items-end gap-2.5 rounded-2xl border border-border bg-card/85 px-3 pb-2.5 shadow-lg backdrop-blur-md",
          className
        )}
        {...props}
      >
        {children}
      </div>
    </DockContext.Provider>
  )
}

export interface DockIconProps {
  children: React.ReactNode
  label?: string
  onClick?: () => void
  className?: string
}

export function DockIcon({
  children,
  label,
  onClick,
  className,
}: DockIconProps) {
  const ref = React.useRef<HTMLButtonElement>(null)
  const ctx = React.useContext(DockContext)
  const prefersReducedMotion = useReducedMotion()
  const fallbackMouseX = useMotionValue(Infinity)
  const mouseX = ctx?.mouseX ?? fallbackMouseX
  const magnification = ctx?.magnification ?? 60
  const distance = ctx?.distance ?? 130

  const distanceCalc = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 }
    return val - bounds.x - bounds.width / 2
  })

  const sizeSync = useTransform(
    distanceCalc,
    [-distance, 0, distance],
    [42, prefersReducedMotion ? 42 : magnification, 42]
  )
  const size = useSpring(sizeSync, { mass: 0.12, stiffness: 190, damping: 14 })

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      style={{ width: size, height: size }}
      className={cn(
        "group relative flex aspect-square items-center justify-center rounded-xl border border-border bg-secondary/80 text-foreground transition-colors hover:border-brand/50 hover:bg-brand/15 hover:text-brand cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      {children}
    </motion.button>
  )
}
