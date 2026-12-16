"use client"

import * as React from "react"
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

export type MetallicButtonSize = "sm" | "md" | "lg" | "icon"

const SIZE_CLASS: Record<MetallicButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-full px-3 text-xs",
  md: "h-10 gap-2 rounded-full px-5 text-sm",
  lg: "h-12 gap-2 rounded-full px-6 text-base",
  icon: "h-8 w-8 rounded-full",
}

const SILVER_DRIFT = {
  duration: 8,
  ease: EASE_IN_OUT,
  repeat: Number.POSITIVE_INFINITY,
} as const

const CHROME_SHIMMER = {
  duration: 0.9,
  ease: EASE_OUT,
} as const

const CHROME_RESET = { duration: 0 } as const

export interface MetallicButtonProps
  extends Omit<HTMLMotionProps<"button">, "children"> {
  /** Height and padding. Default: "md" */
  size?: MetallicButtonSize
  /** Scale while pressed. Default: 0.97 */
  pressScale?: number
  /** Stops the traveling reflection while preserving the chrome rim. */
  paused?: boolean
  children?: React.ReactNode
}

export const MetallicButton = React.forwardRef<
  HTMLButtonElement,
  MetallicButtonProps
>(function MetallicButton(
  {
    size = "md",
    pressScale = 0.97,
    paused = false,
    className,
    children,
    disabled,
    onHoverStart,
    onHoverEnd,
    ...rest
  },
  ref
) {
  const reduce = useReducedMotion()
  const still = paused || Boolean(reduce)
  const [hovered, setHovered] = React.useState(false)

  return (
    <motion.button
      ref={ref}
      data-slot="button-metallic"
      type="button"
      disabled={disabled}
      whileTap={reduce || disabled ? undefined : { scale: pressScale }}
      transition={SPRING_PRESS}
      onHoverStart={(event, info) => {
        setHovered(true)
        onHoverStart?.(event, info)
      }}
      onHoverEnd={(event, info) => {
        setHovered(false)
        onHoverEnd?.(event, info)
      }}
      className={cn(
        "group relative isolate inline-flex cursor-pointer items-center justify-center overflow-hidden border-0 bg-transparent font-medium text-foreground select-none transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        "shadow-[0_8px_22px_rgba(0,0,0,0.16)]",
        SIZE_CLASS[size],
        className
      )}
      {...rest}
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[-18%] z-0 w-[136%] rounded-[inherit] bg-[linear-gradient(105deg,#111_0%,#737373_14%,#fafafa_26%,#525252_38%,#0a0a0a_50%,#a3a3a3_64%,#fff_75%,#404040_87%,#111_100%)]"
        animate={still ? undefined : { x: ["0%", "13%", "0%"] }}
        transition={still ? undefined : SILVER_DRIFT}
      />

      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[-58%] z-[1] w-[52%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.5)_48%,transparent)] opacity-50 blur-[3px] mix-blend-screen"
        animate={still ? undefined : { x: hovered ? "310%" : "0%" }}
        transition={still ? undefined : hovered ? CHROME_SHIMMER : CHROME_RESET}
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] z-[2] rounded-[inherit] bg-background transition-colors group-hover:bg-muted/40"
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[2px] z-[3] rounded-[inherit] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-1px_0_rgba(0,0,0,0.16)]"
      />

      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  )
})
