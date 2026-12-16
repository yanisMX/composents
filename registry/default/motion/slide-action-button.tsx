"use client"

import * as React from "react"
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const

const TOUCH_GESTURE_CLASS = "select-none [-webkit-touch-callout:none]"
const TOUCH_GESTURE_CONTENT_CLASS =
  "[-webkit-touch-callout:none] pointer-coarse:select-none"

export interface SlideActionButtonProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  children: React.ReactNode
  /** Label shown once the slide completes. Default: "Complete" */
  completeLabel?: React.ReactNode
  /** Accessible label for the thumb when `children` is not a string. Default: "Slide action" */
  thumbLabel?: string
  /** Fraction of the track (0 to 1) the thumb must pass to complete. Default: 0.82 */
  threshold?: number
  /** Time before the thumb slides back after completing (ms). Default: 1200 */
  resetDelay?: number
  /** Called when the thumb is released past the threshold, or on Enter or Space. */
  onComplete?: () => void
  /** Classes merged onto the draggable thumb. */
  thumbClassName?: string
  /** Classes merged onto the fill that trails the thumb. */
  fillClassName?: string
}

export function SlideActionButton({
  children,
  completeLabel = "Complete",
  thumbLabel = "Slide action",
  threshold = 0.82,
  resetDelay = 1200,
  onComplete,
  thumbClassName,
  fillClassName,
  className,
  ...rest
}: SlideActionButtonProps) {
  const reduce = useReducedMotion()
  const trackRef = React.useRef<HTMLDivElement>(null)
  const thumbRef = React.useRef<HTMLButtonElement>(null)
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const completedRef = React.useRef(false)
  const x = useMotionValue(0)
  const [maxDistance, setMaxDistance] = React.useState(0)
  const [completed, setCompleted] = React.useState(false)

  const safeDistance = Math.max(maxDistance, 1)
  const dragProgress = useTransform(x, [0, safeDistance], [0, 1])
  const labelOpacity = useTransform(
    x,
    [0, safeDistance * 0.35, safeDistance * 0.65],
    [1, 0.75, 0]
  )
  const iconPath = useTransform(
    dragProgress,
    [0, 0.5, 1],
    [
      "M 8 5 L 15 12 L 8 19",
      "M 7 8 L 12 14 L 17 10",
      "M 5 12 L 10 17 L 19 7",
    ]
  )

  React.useLayoutEffect(() => {
    const track = trackRef.current
    const thumb = thumbRef.current
    if (!track || !thumb) return

    const measure = () => {
      setMaxDistance(Math.max(track.clientWidth - thumb.clientWidth - 8, 0))
    }

    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    observer.observe(thumb)
    return () => observer.disconnect()
  }, [])

  React.useEffect(
    () => () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    },
    []
  )

  const moveTo = (target: number) => {
    if (reduce) {
      x.set(target)
      return
    }
    animate(x, target, SPRING_LAYOUT)
  }

  const reset = () => {
    completedRef.current = false
    setCompleted(false)
    moveTo(0)
  }

  const complete = () => {
    if (completedRef.current || maxDistance === 0) return
    completedRef.current = true
    setCompleted(true)
    moveTo(maxDistance)
    onComplete?.()

    if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    resetTimerRef.current = setTimeout(reset, resetDelay)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    complete()
  }

  return (
    <div
      ref={trackRef}
      data-slot="slide-action-button"
      className={cn(
        "relative h-16 w-72 overflow-hidden rounded-[22px] bg-muted p-1",
        "ring-1 ring-border",
        TOUCH_GESTURE_CONTENT_CLASS,
        className
      )}
      {...rest}
    >
      <motion.span
        aria-hidden="true"
        style={{ scaleX: dragProgress }}
        className={cn(
          "absolute inset-0 origin-left bg-primary will-change-transform",
          fillClassName
        )}
      />

      <motion.span
        aria-hidden="true"
        style={{ opacity: labelOpacity }}
        className="pointer-events-none absolute inset-0 grid place-items-center pl-10 text-sm font-medium text-foreground"
      >
        {children}
      </motion.span>

      <motion.span
        aria-live="polite"
        animate={{ opacity: completed ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : 0.15, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-medium text-primary-foreground"
      >
        {completed ? completeLabel : null}
      </motion.span>

      <motion.button
        ref={thumbRef}
        type="button"
        aria-label={typeof children === "string" ? children : thumbLabel}
        drag={completed ? false : "x"}
        dragConstraints={{ left: 0, right: maxDistance }}
        dragElastic={0}
        dragMomentum={false}
        style={{ x }}
        onDragEnd={() => {
          if (x.get() >= maxDistance * threshold) complete()
          else moveTo(0)
        }}
        onKeyDown={handleKeyDown}
        whileTap={reduce || completed ? undefined : { scale: 0.94 }}
        transition={SPRING_PRESS}
        className={cn(
          "relative z-10 grid size-14 touch-none cursor-grab place-items-center rounded-[18px] bg-primary text-primary-foreground shadow-sm",
          TOUCH_GESTURE_CLASS,
          "outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          completed && "cursor-default bg-background text-foreground",
          thumbClassName
        )}
      >
        <motion.svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
          <motion.path
            d={iconPath}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        </motion.svg>
      </motion.button>
    </div>
  )
}
