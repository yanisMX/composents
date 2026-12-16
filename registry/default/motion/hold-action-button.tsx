"use client"

import * as React from "react"
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

function safeCapturePointer(el: HTMLElement, pointerId: number) {
  try {
    el.setPointerCapture(pointerId)
  } catch {
    // Ignore when pointer capture is refused.
  }
}

function safeReleasePointer(el: HTMLElement, pointerId: number) {
  try {
    if (el.hasPointerCapture(pointerId)) {
      el.releasePointerCapture(pointerId)
    }
  } catch {
    // Ignore when already released.
  }
}

export interface HoldActionButtonProps
  extends Omit<
    HTMLMotionProps<"button">,
    | "children"
    | "type"
    | "onClick"
    | "onPointerDown"
    | "onPointerUp"
    | "onPointerCancel"
    | "onPointerLeave"
    | "onPointerMove"
    | "onKeyDown"
    | "onKeyUp"
  > {
  children: React.ReactNode
  /** Fill rises from the bottom or sweeps in from the left. Default: "vertical" */
  direction?: "vertical" | "horizontal"
  /** Label shown while the button is held. */
  holdingLabel?: React.ReactNode
  /** Label shown once the hold completes. */
  completeLabel?: React.ReactNode
  /** How long the button must be held to complete (ms). Default: 1400 */
  holdDuration?: number
  /** Called once when the fill finishes while still held. */
  onHoldComplete?: () => void
  /** Classes merged onto the liquid fill layer. */
  fillClassName?: string
  /** Classes merged onto the label wrapper. */
  labelClassName?: string
}

export const HoldActionButton = React.forwardRef<
  HTMLButtonElement,
  HoldActionButtonProps
>(function HoldActionButton(
  {
    children,
    direction = "vertical",
    holdingLabel = "Keep holding...",
    completeLabel = "Confirmed",
    holdDuration = 1400,
    onHoldComplete,
    fillClassName,
    labelClassName,
    className,
    disabled,
    onBlur,
    ...rest
  },
  ref
) {
  const reduce = useReducedMotion()
  const completedRef = React.useRef(false)
  const [holding, setHolding] = React.useState(false)
  const [completed, setCompleted] = React.useState(false)

  const startHold = () => {
    if (disabled || holding) return
    completedRef.current = false
    setCompleted(false)
    setHolding(true)
  }

  const cancelHold = () => {
    setHolding(false)
    setCompleted(false)
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    startHold()
    safeCapturePointer(event.currentTarget, event.pointerId)
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    safeReleasePointer(event.currentTarget, event.pointerId)
    cancelHold()
  }

  const handlePointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "touch") cancelHold()
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!holding) return
    const rect = event.currentTarget.getBoundingClientRect()
    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    if (outside) cancelHold()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault()
      startHold()
    }
  }

  const handleKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault()
      cancelHold()
    }
  }

  const handleFillComplete = () => {
    if (!holding || completedRef.current) return
    completedRef.current = true
    setCompleted(true)
    onHoldComplete?.()
  }

  const accessibleName = typeof children === "string" ? children : undefined
  const active = holding || completed
  const activeTransform =
    direction === "horizontal" ? "translateX(0%)" : "translateY(0%)"
  const idleTransform =
    direction === "horizontal" ? "translateX(-100%)" : "translateY(115%)"

  return (
    <motion.button
      ref={ref}
      data-slot="hold-action-button"
      type="button"
      disabled={disabled}
      aria-label={accessibleName}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={cancelHold}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={(event) => {
        cancelHold()
        onBlur?.(event)
      }}
      onContextMenu={(event) => event.preventDefault()}
      whileTap={reduce || disabled ? undefined : { scale: 0.98 }}
      transition={SPRING_PRESS}
      className={cn(
        "relative inline-grid h-12 min-w-56 cursor-pointer touch-none select-none place-items-center overflow-hidden rounded-[var(--hold-radius)] bg-primary px-6 text-primary-foreground",
        "[--hold-radius:9999px]",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [clip-path:inset(0_round_var(--hold-radius))]"
      >
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={
            reduce
              ? { opacity: active ? 1 : 0, transform: "none" }
              : {
                  opacity: 1,
                  transform: active ? activeTransform : idleTransform,
                }
          }
          transition={
            active
              ? { duration: holdDuration / 1000, ease: "linear" }
              : { duration: reduce ? 0.15 : 0.24, ease: EASE_OUT }
          }
          onAnimationComplete={handleFillComplete}
          className={cn(
            "absolute inset-0 bg-brand text-brand will-change-[opacity,transform]",
            fillClassName
          )}
        >
          {!reduce ? (
            direction === "horizontal" ? (
              <motion.svg
                viewBox="0 0 24 240"
                preserveAspectRatio="none"
                aria-hidden="true"
                animate={{
                  transform: active ? "translateY(-50%)" : "translateY(0%)",
                }}
                transition={{
                  duration: 1.1,
                  ease: "linear",
                  repeat: active ? Number.POSITIVE_INFINITY : 0,
                }}
                className="absolute -right-5 top-0 h-[200%] w-6 text-current"
              >
                <path
                  d="M0 0h12C2 20 2 40 12 60s10 40 0 60-10 40 0 60 10 40 0 60H0Z"
                  fill="currentColor"
                />
              </motion.svg>
            ) : (
              <motion.svg
                viewBox="0 0 240 24"
                preserveAspectRatio="none"
                aria-hidden="true"
                animate={{
                  transform: active ? "translateX(-50%)" : "translateX(0%)",
                }}
                transition={{
                  duration: 1.1,
                  ease: "linear",
                  repeat: active ? Number.POSITIVE_INFINITY : 0,
                }}
                className="absolute -top-5 left-0 h-6 w-[200%] text-current"
              >
                <path
                  d="M0 12C20 2 40 2 60 12s40 10 60 0 40-10 60 0 40 10 60 0v12H0Z"
                  fill="currentColor"
                />
              </motion.svg>
            )
          ) : null}
        </motion.span>
      </span>

      <span
        className={cn(
          "relative z-10 grid place-items-center text-sm font-medium tracking-[-0.01em]",
          labelClassName
        )}
      >
        <motion.span
          animate={{ opacity: active ? 0 : 1 }}
          transition={{ duration: reduce ? 0 : 0.12, ease: EASE_OUT }}
          className="col-start-1 row-start-1"
        >
          {children}
        </motion.span>
        <motion.span
          aria-hidden={!holding || completed}
          animate={{ opacity: holding && !completed ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.12, ease: EASE_OUT }}
          className="col-start-1 row-start-1"
        >
          {holdingLabel}
        </motion.span>
        <motion.span
          aria-hidden={!completed}
          animate={{ opacity: completed ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.12, ease: EASE_OUT }}
          className="col-start-1 row-start-1"
        >
          {completeLabel}
        </motion.span>
      </span>
    </motion.button>
  )
})
