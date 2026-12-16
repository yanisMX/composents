"use client"

import * as React from "react"
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const
const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const

export type StatusIconStatus =
  | "idle"
  | "syncing"
  | "success"
  | "warning"
  | "error"

export const statusIconMessages = {
  idle: "Idle",
  syncing: "Syncing",
  success: "Done",
  warning: "Needs attention",
  error: "Failed",
}

export type StatusIconMessages = typeof statusIconMessages

export interface StatusIconProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  /** Which state to show. The icon morphs from one state to the next. Default: "idle" */
  status?: StatusIconStatus
  /** Width and height in px. Default: 20 */
  size?: number
  /** Hides the icon from assistive technology when nearby text states the status. Default: false */
  decorative?: boolean
  /** Override any built-in accessible label. */
  labels?: Partial<StatusIconMessages>
}

const COLOR: Record<StatusIconStatus, string> = {
  idle: "text-muted-foreground/45",
  syncing: "text-foreground",
  success: "text-emerald-500",
  warning: "text-amber-500",
  error: "text-destructive",
}

const SPEED = 420
const SPIN_UP = { duration: 0.4, ease: EASE_OUT } as const
const COAST_S = 0.42
const COAST_EASE = [0.5, 1, 0.89, 1] as const
const BREATH = {
  duration: 1.4,
  ease: EASE_IN_OUT,
  repeat: Number.POSITIVE_INFINITY,
  repeatType: "reverse",
} as const
const ARC_SHORT = 0.16
const ARC_LONG = 0.62
const CLOSE = { type: "spring", duration: 0.5, bounce: 0 } as const
const FILL = { ...SPRING_SWAP, delay: 0.1 } as const
const MARK_IN = { duration: 0.24, ease: EASE_OUT, delay: 0.18 } as const
const OPEN = { duration: 0.3, ease: EASE_OUT } as const
const OUT = { duration: 0.14, ease: EASE_OUT } as const

/**
 * Status icon that morphs smoothly between idle, syncing, success, warning,
 * and error states without swapping glyphs.
 */
export function StatusIcon({
  status = "idle",
  size = 20,
  decorative = false,
  labels,
  className,
  style,
  ...props
}: StatusIconProps) {
  const resolvedLabels = { ...statusIconMessages, ...labels }
  const reduce = useReducedMotion() ?? false
  const syncing = status === "syncing"
  const settled =
    status === "success" || status === "warning" || status === "error"

  const rotate = useMotionValue(0)
  const speed = useMotionValue(0)
  const spinning = React.useRef(false)
  const length = useMotionValue(settled ? 1 : ARC_SHORT)
  const arcOpacity = useMotionValue(syncing || settled ? 1 : 0)
  const running = React.useRef<AnimationPlaybackControls[]>([])

  useAnimationFrame((_, delta) => {
    if (!spinning.current) return
    rotate.set(rotate.get() + (speed.get() * Math.min(delta, 50)) / 1000)
  })

  const sessionRef = React.useRef(0)

  React.useEffect(() => {
    const session = ++sessionRef.current
    for (const controls of running.current) controls.stop()
    running.current = []
    const run = (controls: AnimationPlaybackControls) =>
      running.current.push(controls)

    const coast = () => {
      const velocity = spinning.current ? speed.get() : 0
      spinning.current = false
      speed.set(0)
      if (velocity <= 0) return
      run(
        animate(rotate, rotate.get() + (velocity * COAST_S) / 2, {
          duration: COAST_S,
          ease: COAST_EASE,
        })
      )
    }

    if (syncing) {
      run(animate(arcOpacity, 1, OUT))
      if (reduce) {
        length.set(0.3)
        return
      }
      speed.set(
        spinning.current ? speed.get() : Math.max(0, rotate.getVelocity())
      )
      spinning.current = true
      run(animate(speed, SPEED, SPIN_UP))
      run(
        animate(length, ARC_SHORT, {
          ...OPEN,
          onComplete: () => {
            if (session !== sessionRef.current) return
            run(animate(length, [ARC_SHORT, ARC_LONG], BREATH))
          },
        })
      )
    } else if (settled) {
      run(animate(arcOpacity, 1, OUT))
      if (reduce) {
        length.set(1)
        return
      }
      coast()
      run(animate(length, 1, { ...CLOSE, velocity: length.getVelocity() }))
    } else {
      run(animate(arcOpacity, 0, OUT))
      if (!reduce) coast()
    }

    return () => {
      for (const controls of running.current) controls.stop()
    }
  }, [syncing, settled, reduce, rotate, speed, length, arcOpacity])

  React.useEffect(
    () => () => {
      spinning.current = false
    },
    []
  )

  const mark = (shown: boolean) => ({
    initial: false as const,
    animate: reduce
      ? { opacity: shown ? 1 : 0 }
      : { pathLength: shown ? 1 : 0, opacity: shown ? 1 : 0 },
    transition: reduce ? { duration: 0.12 } : shown ? MARK_IN : OUT,
  })

  const frame = {
    "data-slot": "status-icon",
    "data-status": status,
    className: cn(
      "inline-grid shrink-0 place-items-center transition-colors duration-200",
      COLOR[status],
      className
    ),
    style: { width: size, height: size, ...style },
    ...props,
  }

  const icon = (
    <>
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        style={{ rotate }}
        className="col-start-1 row-start-1 size-full overflow-visible"
      >
        <motion.circle
          cx="12"
          cy="12"
          r="9.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          transform="rotate(-90 12 12)"
          style={{ pathLength: length, opacity: arcOpacity }}
        />
      </motion.svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="col-start-1 row-start-1 size-full overflow-visible"
      >
        <motion.circle
          cx="12"
          cy="12"
          r="9.5"
          stroke="currentColor"
          strokeWidth="2"
          initial={false}
          animate={{ opacity: status === "idle" ? 0.9 : 0 }}
          transition={OUT}
        />
        <motion.circle
          cx="12"
          cy="12"
          r="10.5"
          fill="currentColor"
          initial={false}
          animate={
            reduce
              ? { opacity: settled ? 1 : 0 }
              : { opacity: settled ? 1 : 0, scale: settled ? 1 : 0.6 }
          }
          transition={settled ? (reduce ? { duration: 0.15 } : FILL) : OUT}
        />
        <motion.path
          d="M7.8 12.3l2.8 2.8 5.6-5.8"
          stroke="var(--destructive-foreground)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...mark(status === "success")}
        />
        <motion.path
          d="M12 7.4v5.2"
          stroke="var(--destructive-foreground)"
          strokeWidth="2.2"
          strokeLinecap="round"
          {...mark(status === "warning")}
        />
        <motion.path
          d="M12 16.3v.01"
          stroke="var(--destructive-foreground)"
          strokeWidth="2.6"
          strokeLinecap="round"
          {...mark(status === "warning")}
        />
        <motion.path
          d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"
          stroke="var(--destructive-foreground)"
          strokeWidth="2.2"
          strokeLinecap="round"
          {...mark(status === "error")}
        />
      </svg>
    </>
  )

  return decorative ? (
    <span aria-hidden="true" {...frame}>
      {icon}
    </span>
  ) : (
    <span role="img" aria-label={resolvedLabels[status]} {...frame}>
      {icon}
    </span>
  )
}
