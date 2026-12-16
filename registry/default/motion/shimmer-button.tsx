import * as React from "react"
import { motion, type HTMLMotionProps } from "motion/react"

import { cn } from "@/lib/utils"

export interface ShimmerButtonProps
  extends Omit<HTMLMotionProps<"button">, "children"> {
  children: React.ReactNode
  shimmerColor?: string
  borderRadius?: string
  surfaceClassName?: string
}

export function ShimmerButton({
  children,
  className,
  shimmerColor = "var(--brand)",
  borderRadius = "9999px",
  surfaceClassName,
  ...props
}: ShimmerButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      style={{ borderRadius }}
      className={cn(
        "group relative inline-flex overflow-hidden p-[1.5px] font-medium text-sm text-foreground shadow-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-1000%] animate-[shimmer-spin_3s_linear_infinite]"
        style={{
          backgroundImage: `conic-gradient(from 90deg at 50% 50%, transparent 0%, transparent 65%, ${shimmerColor} 82%, var(--brand-secondary) 92%, transparent 100%)`,
        }}
      />
      <span
        style={{ borderRadius }}
        className={cn(
          "relative inline-flex h-full w-full items-center justify-center gap-2 bg-background/95 px-5 py-2.5 text-foreground backdrop-blur-md transition-colors group-hover:bg-background/85",
          surfaceClassName
        )}
      >
        {children}
      </span>
    </motion.button>
  )
}
