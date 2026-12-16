"use client"

import * as React from "react"
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react"

import { cn } from "@/lib/utils"

const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

const SPRING_GLIDE = {
  stiffness: 700,
  damping: 50,
  mass: 0.5,
} as const

const TOUCH_GESTURE_CLASS = "select-none [-webkit-touch-callout:none]"

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function capturePointer(element: Element, pointerId: number) {
  try {
    element.setPointerCapture(pointerId)
  } catch {
    // Pointer is no longer active; implicit capture still applies on touch.
  }
}

function releasePointer(element: Element, pointerId: number) {
  try {
    if (element.hasPointerCapture(pointerId)) {
      element.releasePointerCapture(pointerId)
    }
  } catch {
    // Capture was already released by the browser.
  }
}

/**
 * Nearest legal value on `[min, max]` for the given step. `max` counts as a
 * candidate when `step` does not evenly divide the range.
 */
export function snapSliderValue(
  next: number,
  min: number,
  max: number,
  step: number
): number {
  if (!(max > min)) return min
  if (!(step > 0)) return clamp(next, min, max)
  const whole = Math.floor(Number(((max - min) / step).toFixed(6)))
  const lastWhole = Number((min + whole * step).toFixed(6))
  const toGrid = clamp(
    Math.round((next - min) / step) * step + min,
    min,
    lastWhole
  )
  const snapped =
    lastWhole < max && Math.abs(next - max) <= Math.abs(next - toGrid)
      ? max
      : toGrid
  return Number(snapped.toFixed(6))
}

export interface FluidSliderProps {
  /** The current value, for controlled use. */
  value?: number
  /** The initial value when uncontrolled. Default: 0 */
  defaultValue?: number
  /** Called with the snapped value whenever a drag or key press changes it. */
  onValueChange?: (value: number) => void
  /** Lowest value on the track. Default: 0 */
  min?: number
  /** Highest value on the track. Default: 100 */
  max?: number
  /** Increment values snap to when dragging or using arrow keys. Default: 1 */
  step?: number
  /** Ignores pointer and keyboard input. Default: false */
  disabled?: boolean
  /** Accessible name for the slider handle. */
  "aria-label"?: string
  /** Announced instead of the raw number when the value carries a unit or suffix. */
  formatValueText?: (value: number) => string
  /** Text shown on the left of the track. */
  label?: string
  /** Formats the value shown on the right. Default: `(v) => \`${v}%\`` */
  format?: (value: number) => string
  /** Classes merged onto the slider track, the root element. */
  className?: string
}

/**
 * Thumbless pill slider: the whole track is the control. The fill glides to
 * the value behind a rounded liquid cap while the label inverts cleanly as
 * the fill covers it.
 */
export function FluidSlider({
  value,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  "aria-label": ariaLabel,
  formatValueText,
  label,
  format = (v) => `${v}%`,
  className,
}: FluidSliderProps) {
  const reduce = useReducedMotion() ?? false
  const trackRef = React.useRef<HTMLDivElement>(null)
  const sliderEl = React.useRef<HTMLButtonElement | null>(null)
  const draggingRef = React.useRef(false)
  const [internal, setInternal] = React.useState(defaultValue)
  const [dragging, setDragging] = React.useState(false)

  const controlled = value !== undefined
  const lo = min
  const hi = max > min ? max : min
  const stride = step > 0 ? step : 1
  const current = clamp(controlled ? value : internal, lo, hi)
  const percent = hi > lo ? ((current - lo) / (hi - lo)) * 100 : 0

  const commit = React.useCallback(
    (next: number) => {
      const clean = snapSliderValue(next, lo, hi, stride)
      if (!controlled) setInternal(clean)
      onValueChange?.(clean)
    },
    [controlled, onValueChange, lo, hi, stride]
  )

  const commitFromX = React.useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect()
      if (!rect || rect.width === 0) return
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
      commit(lo + ratio * (hi - lo))
    },
    [commit, lo, hi]
  )

  const onPointerDown = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return
      draggingRef.current = true
      setDragging(true)
      capturePointer(event.currentTarget, event.pointerId)
      sliderEl.current?.focus({ preventScroll: true })
      commitFromX(event.clientX)
    },
    [disabled, commitFromX]
  )

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || disabled) return
      commitFromX(event.clientX)
    },
    [disabled, commitFromX]
  )

  const endDrag = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      releasePointer(event.currentTarget, event.pointerId)
      draggingRef.current = false
      setDragging(false)
    },
    []
  )

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return
      const map: Record<string, number> = {
        ArrowRight: current + stride,
        ArrowUp: current + stride,
        ArrowLeft: current - stride,
        ArrowDown: current - stride,
        PageUp: current + stride * 10,
        PageDown: current - stride * 10,
        Home: lo,
        End: hi,
      }
      if (event.key in map) {
        event.preventDefault()
        commit(map[event.key])
      }
    },
    [disabled, current, stride, lo, hi, commit]
  )

  const target = useMotionValue(percent)
  React.useEffect(() => {
    target.set(percent)
  }, [percent, target])
  const smooth = useSpring(target, SPRING_GLIDE)
  const pos = reduce ? target : smooth
  const uncovered = useTransform(pos, (v) => 100 - v)
  const clipPath = useMotionTemplate`inset(0 ${uncovered}% 0 0 round 9999px)`

  const valueTextFormatter = formatValueText ?? format

  const row = (
    <>
      {label ? <span className="truncate">{label}</span> : <span />}
      <span className="tabular-nums">{format(current)}</span>
    </>
  )

  return (
    <motion.div
      data-slot="range-slider-fluid"
      ref={trackRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      animate={reduce ? undefined : { scale: dragging ? 1.03 : 1 }}
      transition={SPRING_PRESS}
      className={cn(
        "relative flex h-12 w-full touch-none overflow-hidden rounded-full bg-muted",
        TOUCH_GESTURE_CLASS,
        disabled
          ? "pointer-events-none opacity-50"
          : "cursor-grab active:cursor-grabbing",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-5 text-sm font-medium text-foreground">
        {row}
      </div>

      <motion.div className="absolute inset-0" style={{ clipPath }}>
        <div className="absolute inset-0 bg-primary" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-5 text-sm font-medium text-primary-foreground">
          {row}
        </div>
      </motion.div>

      <button
        ref={sliderEl}
        type="button"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel ?? label}
        aria-valuemin={lo}
        aria-valuemax={hi}
        aria-valuenow={current}
        aria-valuetext={valueTextFormatter(current)}
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
        className="absolute inset-0 touch-none rounded-full outline-none ring-inset ring-ring/50 focus-visible:ring-4"
      />
    </motion.div>
  )
}
