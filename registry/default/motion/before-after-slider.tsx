"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type AnimationPlaybackControls,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const
const SPRING_MOUSE = { stiffness: 200, damping: 15, mass: 0.3 } as const
const SPRING_GLIDE = { stiffness: 700, damping: 50, mass: 0.5 } as const

const clamp = (value: number) => Math.min(100, Math.max(0, value))
const round = (value: number) => Math.round(value * 100) / 100
const TOUCH_SLOP = 6
const HANDLE_RADIUS = 20
const HINT_REACH = 10
const HINT_DURATION = 1.6
const BEND_SPEED = 250
const BEND_MAX = 0.12
const CHEVRON_SPLIT = { rest: 0, hover: 1.5, drag: 3 }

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

function useHoverCapable() {
  const [capable, setCapable] = React.useState(true)
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
    setCapable(mq.matches)
    const onChange = (event: MediaQueryListEvent) => setCapable(event.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  return capable
}

interface GestureState {
  id: number
  left: number
  width: number
  startX: number
  startY: number
  offset: number
  active: boolean
}

export interface BeforeAfterSliderProps {
  /** Shown on the left of the divider. */
  before: React.ReactNode
  /** Shown on the right of the divider. */
  after: React.ReactNode
  /** Divider position as a percent (0 to 100), controlled. */
  value?: number
  /** Starting position when uncontrolled. Default: 50 */
  defaultValue?: number
  /** Called with the new position (percent) as the divider moves. */
  onValueChange?: (value: number) => void
  /** Show corner labels. Default: true */
  showLabels?: boolean
  /** Left label text. Default: "Before" */
  beforeLabel?: string
  /** Right label text. Default: "After" */
  afterLabel?: string
  /** Accessible name for the slider handle. */
  ariaLabel?: string
  /** Sweep once when first scrolled into view. Default: true */
  hint?: boolean
  /** Lock the divider in place. Default: false */
  disabled?: boolean
  /** Classes merged onto the frame. */
  className?: string
}

export function BeforeAfterSlider({
  before,
  after,
  value,
  defaultValue = 50,
  onValueChange,
  showLabels = true,
  beforeLabel = "Before",
  afterLabel = "After",
  ariaLabel = "Before and after comparison",
  hint = true,
  disabled = false,
  className,
}: BeforeAfterSliderProps) {
  const reduce = useReducedMotion()
  const [internal, setInternal] = React.useState(() => clamp(defaultValue))
  const controlled = value !== undefined
  const current = clamp(controlled ? value : internal)
  const [dragging, setDragging] = React.useState(false)
  const [hovered, setHovered] = React.useState(false)
  const hoverCapable = useHoverCapable()
  const gesture = React.useRef<GestureState | null>(null)
  const frameRef = React.useRef<HTMLDivElement>(null)
  const handleRef = React.useRef<HTMLDivElement>(null)
  const inView = useInView(frameRef, { once: true, amount: 0.6 })
  const hintState = React.useRef<"pending" | "done">(hint ? "pending" : "done")
  const hintRun = React.useRef<AnimationPlaybackControls | null>(null)
  const glide = React.useRef(false)

  const position = useMotionValue(current)
  const width = useMotionValue(0)
  const height = useMotionValue(0)
  const velocity = useVelocity(position)
  const pull = useTransform(velocity, [-BEND_SPEED, 0, BEND_SPEED], [-1, 0, 1])
  const bend = useSpring(
    useTransform(pull, (amount) => (reduce ? 0 : amount)),
    SPRING_MOUSE
  )

  const clipPath = useTransform(
    [position, bend, width, height],
    ([p, amount, w, h]: number[]) => {
      if (!w || !h) return `inset(0 ${100 - p}% 0 0)`
      const middle = (p / 100) * w
      const trail = amount * BEND_MAX * h
      return `path("M0 0 L${middle - trail} 0 Q${middle + trail} ${h / 2} ${middle - trail} ${h} L0 ${h} Z")`
    }
  )

  const lineD = useTransform(
    [position, bend, width, height],
    ([p, amount, w, h]: number[]) => {
      const trail = w ? ((amount * BEND_MAX * h) / w) * 100 : 0
      return `M${p - trail} 0 Q${p + trail} 50 ${p - trail} 100`
    }
  )

  const dividerX = useTransform(position, (p) => `${p}%`)
  const beforeOpacity = useTransform(position, [8, 22], [0, 1])
  const afterOpacity = useTransform(position, [78, 92], [1, 0])

  React.useLayoutEffect(() => {
    if (reduce || !glide.current) {
      position.stop()
      if (reduce) position.jump(current)
      else position.set(current)
      return
    }
    glide.current = false
    animate(position, current, { type: "spring", ...SPRING_GLIDE })
  }, [current, position, reduce])

  React.useEffect(() => () => position.stop(), [position])

  React.useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const measure = () => {
      width.set(frame.offsetWidth)
      height.set(frame.offsetHeight)
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [width, height])

  React.useEffect(() => {
    if (!inView || reduce || disabled || hintState.current !== "pending") return
    const from = position.get()
    const right = Math.min(100, from + HINT_REACH)
    const left = Math.max(0, from - HINT_REACH)
    const run = animate(position, [from, right, left, from], {
      duration: HINT_DURATION,
      ease: EASE_IN_OUT,
      times: [0, 0.3, 0.7, 1],
      delay: 0.25,
    })
    hintRun.current = run
    run.then(() => {
      if (hintRun.current !== run) return
      hintRun.current = null
      hintState.current = "done"
    })
    return () => {
      if (hintRun.current !== run) return
      run.stop()
      hintRun.current = null
      position.jump(from)
    }
  }, [inView, reduce, disabled, position])

  const stopHint = () => {
    hintState.current = "done"
    if (!hintRun.current) return
    hintRun.current.stop()
    hintRun.current = null
    position.jump(current)
  }

  const commit = (next: number, smooth: boolean) => {
    const clean = round(clamp(next))
    if (clean === current) return
    glide.current = smooth
    if (!controlled) setInternal(clean)
    onValueChange?.(clean)
  }

  const fromPointer = (active: GestureState, clientX: number) =>
    ((clientX - active.left - active.offset) / active.width) * 100

  const start = (
    event: React.PointerEvent<HTMLDivElement>,
    active: GestureState
  ) => {
    active.active = true
    setDragging(true)
    safeCapturePointer(event.currentTarget, event.pointerId)
    handleRef.current?.focus({ preventScroll: true })
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0 || gesture.current) return
    stopHint()
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const dividerPx = (position.get() / 100) * rect.width
    const pointerPx = event.clientX - rect.left
    const onHandle = Math.abs(pointerPx - dividerPx) <= HANDLE_RADIUS
    const active: GestureState = {
      id: event.pointerId,
      left: rect.left,
      width: rect.width,
      startX: event.clientX,
      startY: event.clientY,
      offset: onHandle ? pointerPx - dividerPx : 0,
      active: false,
    }
    gesture.current = active
    if (event.pointerType === "touch") return
    event.preventDefault()
    start(event, active)
    if (!onHandle) commit(fromPointer(active, event.clientX), true)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = gesture.current
    if (!active || active.id !== event.pointerId || disabled) return
    if (!active.active) {
      const dx = Math.abs(event.clientX - active.startX)
      const dy = Math.abs(event.clientY - active.startY)
      if (dx < TOUCH_SLOP && dy < TOUCH_SLOP) return
      if (dy >= dx) {
        gesture.current = null
        return
      }
      start(event, active)
    }
    commit(fromPointer(active, event.clientX), false)
  }

  const end = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = gesture.current
    if (!active || active.id !== event.pointerId) return
    gesture.current = null
    if (!active.active && event.type === "pointerup" && !disabled) {
      commit(fromPointer(active, event.clientX), true)
    }
    setDragging(false)
    safeReleasePointer(event.currentTarget, event.pointerId)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const step = event.shiftKey ? 10 : 1
    const next = {
      ArrowRight: current + step,
      ArrowUp: current + step,
      ArrowLeft: current - step,
      ArrowDown: current - step,
      PageUp: current + 10,
      PageDown: current - 10,
      Home: 0,
      End: 100,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    stopHint()
    commit(next, true)
  }

  const chipClass =
    "pointer-events-none absolute top-3 rounded-full bg-foreground/75 px-2.5 py-1 text-xs font-medium text-background backdrop-blur-sm"

  return (
    <div
      ref={frameRef}
      data-slot="before-after-slider"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) end(event)
      }}
      onDragStart={(event) => event.preventDefault()}
      className={cn(
        "relative isolate aspect-[3/2] w-full select-none touch-pan-y overflow-hidden rounded-2xl border border-border bg-muted",
        disabled
          ? "opacity-60"
          : dragging
            ? "cursor-grabbing"
            : "cursor-ew-resize",
        className
      )}
    >
      <div className="absolute inset-0">{after}</div>
      <motion.div className="absolute inset-0" style={{ clipPath }}>
        {before}
      </motion.div>

      {showLabels ? (
        <div aria-hidden="true">
          <motion.span
            className={cn(chipClass, "left-3")}
            style={{ opacity: beforeOpacity }}
          >
            {beforeLabel}
          </motion.span>
          <motion.span
            className={cn(chipClass, "right-3")}
            style={{ opacity: afterOpacity }}
          >
            {afterLabel}
          </motion.span>
        </div>
      ) : null}

      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <motion.path
          d={lineD}
          fill="none"
          stroke="var(--foreground)"
          strokeOpacity={0.2}
          strokeLinecap="square"
          vectorEffect="non-scaling-stroke"
          initial={false}
          animate={{ strokeWidth: dragging && !reduce ? 5.5 : 4 }}
          transition={SPRING_PRESS}
        />
        <motion.path
          d={lineD}
          fill="none"
          stroke="var(--background)"
          strokeLinecap="square"
          vectorEffect="non-scaling-stroke"
          initial={false}
          animate={{ strokeWidth: dragging && !reduce ? 3.5 : 2 }}
          transition={SPRING_PRESS}
        />
      </svg>

      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ x: dividerX }}
      >
        <div className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2">
          <motion.div
            ref={handleRef}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label={ariaLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(current)}
            aria-valuetext={`${Math.round(current)}% ${beforeLabel}`}
            aria-orientation="horizontal"
            aria-disabled={disabled || undefined}
            onKeyDown={onKeyDown}
            onPointerEnter={(event) => {
              if (hoverCapable && event.pointerType !== "touch") {
                setHovered(true)
              }
            }}
            onPointerLeave={() => setHovered(false)}
            animate={{
              scale: reduce ? 1 : dragging ? 1.08 : hovered ? 1.04 : 1,
            }}
            transition={SPRING_PRESS}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {([ChevronLeft, ChevronRight] as const).map((Icon, index) => {
              const split = reduce
                ? 0
                : CHEVRON_SPLIT[dragging ? "drag" : hovered ? "hover" : "rest"]
              return (
                <motion.span
                  key={index === 0 ? "left" : "right"}
                  aria-hidden="true"
                  animate={{ x: index === 0 ? -split : split }}
                  transition={SPRING_PRESS}
                  className={cn("flex", index === 0 ? "-mr-1" : "-ml-1")}
                >
                  <Icon className="size-3.5" strokeWidth={2.5} />
                </motion.span>
              )
            })}
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
