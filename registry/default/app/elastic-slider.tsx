"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type MotionStyle,
} from "motion/react"

import { cn } from "@/lib/utils"

export interface ElasticSliderMark {
  value: number
  label?: string
}

export interface ElasticSliderProps {
  /** Visible label; it also names the thumb. */
  label?: string
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /** Runs once a drag is released or a key changes the value. */
  onValueCommit?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** PageUp, PageDown, and Shift with an arrow move this far. Defaults to a tenth of the range. */
  largeStep?: number
  /** Detents. A dragged thumb clicks into each one and holds for a few pixels before letting go. */
  marks?: (number | ElasticSliderMark)[]
  /** Formats the readout, the bubble, and the spoken value. */
  format?: (value: number) => string
  /** Show the value beside the label. The bubble over the thumb still appears while dragging or using keys. */
  showValue?: boolean
  /** Icons at either end. The one on the side being pulled past its limit is pushed outward with the track. */
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
  /** Submits the value with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

type DragState = {
  pointer: number
  grab: number
  samples: { t: number; p: number }[]
  detent: number | null
  edge: number
  type: string
}

const SPRING_SNAPPY = {
  type: "spring" as const,
  visualDuration: 0.2,
  bounce: 0.15,
}
const DURATION_INSTANT = 0.1
const DURATION_FAST = 0.15
const DURATION_CONSIDERED = 0.32
const BLUR_SUBTLE = 2
const ENTER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]
const EXIT_EASE: [number, number, number, number] = [0.2, 0, 0, 1]

function physicalSpring(
  { visualDuration, bounce }: { visualDuration: number; bounce: number },
  restDelta = 0.002
) {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return {
    type: "spring" as const,
    stiffness: root * root,
    damping: 2 * (1 - bounce) * root,
    restDelta,
    restSpeed: restDelta * 10,
  }
}

const THUMB_SPRING = physicalSpring(SPRING_SNAPPY)
const SNAP_BACK = physicalSpring({ visualDuration: 0.5, bounce: 0.42 }, 0.05)

const STRETCH = 26
const DETENT_PX = 7
const BUMP_PX = 260

function rubber(distance: number, limit = STRETCH) {
  return (
    Math.sign(distance) *
    (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) *
    limit
  )
}

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value))
}

function decimalsOf(value: number) {
  return (String(value).split(".")[1] ?? "").length
}

const bubbleIn = {
  opacity: 0,
  scale: 0.7,
  y: 6,
  filter: `blur(${BLUR_SUBTLE}px)`,
}
const bubbleRest = {
  opacity: 1,
  scale: 1,
  y: 0,
  filter: "blur(0px)",
  transitionEnd: { filter: "none" },
}
const bubbleOut = {
  opacity: 0,
  scale: 0.85,
  y: 4,
  filter: `blur(${BLUR_SUBTLE}px)`,
  transition: { duration: DURATION_INSTANT, ease: EXIT_EASE },
}
const bubbleEnter = {
  ...SPRING_SNAPPY,
  opacity: { duration: DURATION_FAST, ease: ENTER_EASE },
  filter: { duration: DURATION_FAST, ease: ENTER_EASE },
}

/**
 * Elastic single-value slider with rubber-band overstretch past limits, velocity-swaying value bubble,
 * swelling thumb, and magnetic detent marks.
 */
export function ElasticSlider({
  label = "Volume",
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  marks,
  format,
  showValue = true,
  startIcon,
  endIcon,
  name,
  disabled = false,
  className,
}: ElasticSliderProps) {
  const reduced = useReducedMotion() ?? false
  const labelId = React.useId()
  const step = stepProp > 0 ? stepProp : 1
  const span = max - min || 1
  const decimals = Math.max(decimalsOf(step), decimalsOf(min))
  const [internal, setInternal] = React.useState(() =>
    clamp(defaultValue ?? min, min, max)
  )
  const current = value === undefined ? internal : clamp(value, min, max)

  const formatValue =
    format ??
    ((input: number) =>
      input.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }))
  const pct = (input: number) => ((input - min) / span) * 100
  const valueAt = (percent: number) => min + (percent / 100) * span
  const snap = (input: number) =>
    clamp(
      Number((min + Math.round((input - min) / step) * step).toFixed(decimals)),
      min,
      max
    )
  const markList = (marks ?? [])
    .map((mark) =>
      typeof mark === "number" ? ({ value: mark } as ElasticSliderMark) : mark
    )
    .filter((mark) => mark.value >= min && mark.value <= max)

  const trackRef = React.useRef<HTMLDivElement>(null)
  const thumbRef = React.useRef<HTMLDivElement>(null)
  const tickRefs = React.useRef(new Map<number, HTMLSpanElement>())
  const latest = React.useRef(current)
  const goal = React.useRef(pct(current))
  const drag = React.useRef<DragState | null>(null)
  const width = React.useRef(1)
  const lingerTimer = React.useRef<number | undefined>(undefined)

  const [dragging, setDragging] = React.useState(false)
  const [keyed, setKeyed] = React.useState(false)
  const [linger, setLinger] = React.useState(false)

  const pos = useMotionValue(pct(current))
  const lag = useMotionValue(0)
  const over = useMotionValue(0)
  const press = useMotionValue(0)
  const shown = useTransform(() => pos.get() + lag.get())
  const thumbX = useTransform(shown, (at) => `${at - 100}%`)
  const clipPath = useTransform(
    shown,
    (at) => `inset(0 ${(100 - clamp(at, 0, 100)).toFixed(3)}% 0 0 round 999px)`
  )
  const scaleX = useTransform(over, (px) => 1 + Math.abs(px) / width.current)
  const originX = useTransform(over, (px) => (px < 0 ? 1 : 0))
  const scaleY = useTransform(
    () => (1 + press.get() * 0.45) * (1 - (Math.abs(over.get()) / STRETCH) * 0.32)
  )
  const startShift = useTransform(over, (px) => Math.min(0, px))
  const endShift = useTransform(over, (px) => Math.max(0, px))

  const trailed = useSpring(shown, { stiffness: 420, damping: 30, mass: 0.7 })
  const bubbleAt = reduced ? shown : trailed
  const bubbleX = useTransform(bubbleAt, (at) => `${at - 100}%`)
  const speed = useVelocity(trailed)
  const rotate = useTransform(speed, (velocity) =>
    reduced ? 0 : clamp((-velocity / 100) * width.current * 0.009, -11, 11)
  )

  const emit = (next: number) => {
    if (latest.current === next) return
    latest.current = next
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }

  React.useLayoutEffect(() => {
    latest.current = current
    const target = pct(current)
    if (drag.current || goal.current === target) return
    goal.current = target
    const from = pos.get() + lag.get()
    lag.jump(0)
    pos.jump(from)
    if (reduced) pos.jump(target)
    else animate(pos, target, THUMB_SPRING)
  })

  React.useEffect(() => {
    const node = trackRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) width.current = entry.contentRect.width || 1
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => () => window.clearTimeout(lingerTimer.current), [])

  function pulse(mark: number, haptic: boolean) {
    const node = tickRefs.current.get(mark)
    if (node && !reduced) {
      animate(
        node,
        { scale: [1, 2.1, 1] },
        { duration: DURATION_CONSIDERED, ease: ENTER_EASE }
      )
    }
    if (haptic && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate?.(6)
    }
  }

  function glide(placed: number) {
    const from = pos.get() + lag.get()
    pos.set(placed)
    if (reduced) {
      lag.jump(0)
      return
    }
    lag.jump(from - placed)
    animate(lag, 0, THUMB_SPRING)
  }

  const detentAt = (percent: number) => {
    let best: number | null = null
    let gap = DETENT_PX + 1
    for (const mark of markList) {
      const distance = Math.abs(((percent - pct(mark.value)) / 100) * width.current)
      if (distance <= DETENT_PX && distance < gap) {
        best = mark.value
        gap = distance
      }
    }
    return best
  }

  function follow(state: DragState, at: number, time: number, first = false) {
    const raw = at - state.grab
    const edge = clamp(raw, 0, 100)
    over.set(reduced ? 0 : rubber(((raw - edge) / 100) * width.current))
    const detent = detentAt(edge)
    const placed = detent === null ? edge : pct(detent)
    if (first || detent !== state.detent) {
      if (detent !== null && !first) pulse(detent, state.type === "touch")
      glide(placed)
    } else {
      pos.set(placed)
    }
    state.detent = detent
    state.edge = edge
    state.samples.push({ t: time, p: placed })
    if (state.samples.length > 6) state.samples.shift()
    emit(detent ?? snap(valueAt(edge)))
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect) return
    width.current = rect.width || 1
    const at = ((event.clientX - rect.left) / width.current) * 100
    const grabbed = !!(event.target as HTMLElement).closest("[data-thumb]")
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Ignore if pointer capture is unavailable.
    }
    const from = pos.get() + lag.get()
    lag.jump(0)
    pos.jump(from)
    const state: DragState = {
      pointer: event.pointerId,
      grab: grabbed ? at - from : 0,
      samples: [],
      detent: null,
      edge: from,
      type: event.pointerType,
    }
    drag.current = state
    setDragging(true)
    window.clearTimeout(lingerTimer.current)
    setLinger(false)
    thumbRef.current?.focus({ preventScroll: true })
    if (reduced) press.jump(1)
    else animate(press, 1, SPRING_SNAPPY)
    follow(state, grabbed ? from + state.grab : at, event.timeStamp, true)
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect) return
    follow(
      state,
      ((event.clientX - rect.left) / (rect.width || 1)) * 100,
      event.timeStamp
    )
  }

  function onPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    drag.current = null
    const samples = state.samples
    const first = samples[0]
    const last = samples[samples.length - 1]
    const elapsed = last && first ? (last.t - first.t) / 1000 : 0
    const velocity =
      (elapsed > 0.008 && event.timeStamp - last!.t < 60
        ? (last!.p - first!.p) / elapsed
        : 0) + lag.getVelocity()
    const next = state.detent ?? snap(valueAt(state.edge))
    const from = pos.get() + lag.get()
    const target = pct(next)
    lag.jump(0)
    pos.jump(from)
    goal.current = target
    if (reduced) {
      pos.jump(target)
      over.jump(0)
      press.jump(0)
    } else {
      animate(pos, target, { ...THUMB_SPRING, velocity })
      animate(over, 0, { ...SNAP_BACK, velocity: over.getVelocity() })
      animate(press, 0, SPRING_SNAPPY)
    }
    emit(next)
    setDragging(false)
    setLinger(true)
    lingerTimer.current = window.setTimeout(() => setLinger(false), 700)
    onValueCommit?.(next)
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    const now = latest.current
    const large = largeStep ?? Math.max(step, snap(min + span / 10) - min)
    const moves: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: large,
      PageDown: -large,
    }
    let wanted: number
    if (event.key === "Home") wanted = min
    else if (event.key === "End") wanted = max
    else if (event.key in moves) {
      wanted =
        now +
        (event.shiftKey && event.key.startsWith("Arrow")
          ? Math.sign(moves[event.key]!) * large
          : moves[event.key]!)
    } else return

    event.preventDefault()
    setKeyed(true)
    const next = snap(wanted)
    if (next === now) {
      const toward = Math.sign(wanted - now)
      if (toward && !reduced) {
        animate(over, 0, { ...SNAP_BACK, velocity: toward * BUMP_PX })
      }
      return
    }
    emit(next)
    if (markList.some((mark) => mark.value === next)) pulse(next, false)
    onValueCommit?.(next)
  }

  const text = formatValue(current)
  const labelled = markList.filter((mark) => mark.label)
  const bubble = dragging || keyed || linger

  return (
    <div
      data-slot="elastic-slider"
      data-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-tag={bubble || undefined}
      data-marks={labelled.length > 0 || undefined}
      className={cn(
        "grid w-full min-w-0 select-none gap-2 text-sm text-foreground [--elastic-thumb:24px] [--elastic-track:8px]",
        disabled && "opacity-50",
        dragging && "cursor-grabbing",
        className
      )}
    >
      <div className="flex min-w-0 items-baseline justify-between gap-4">
        <span id={labelId} className="min-w-0 font-medium">
          {label}
        </span>
        {showValue && (
          <span
            aria-hidden="true"
            className={cn(
              "shrink-0 whitespace-nowrap tabular-nums text-muted-foreground transition-opacity duration-150",
              bubble && "opacity-0"
            )}
          >
            {text}
          </span>
        )}
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
        {startIcon && (
          <motion.span
            style={{ x: startShift }}
            aria-hidden="true"
            className="col-start-1 row-start-1 mr-3 flex text-muted-foreground will-change-transform"
          >
            {startIcon}
          </motion.span>
        )}

        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onMouseDown={(event) => event.preventDefault()}
          className={cn(
            "relative col-start-2 row-start-1 h-11 touch-pan-y",
            disabled
              ? "cursor-not-allowed"
              : dragging
                ? "cursor-grabbing"
                : "cursor-pointer"
          )}
        >
          <div
            ref={trackRef}
            className="absolute left-[calc(var(--elastic-thumb)/2)] right-[calc(var(--elastic-thumb)/2)] top-1/2 -mt-[calc(var(--elastic-track)/2)] h-[var(--elastic-track)]"
          >
            <motion.div
              style={{ scaleX, scaleY, originX }}
              className="absolute inset-0 rounded-full bg-muted will-change-transform"
            >
              <motion.div
                style={{ clipPath }}
                className="absolute inset-0 rounded-[inherit] bg-primary"
              />
            </motion.div>

            {markList
              .filter((mark) => mark.value > min && mark.value < max)
              .map((mark) => {
                const isOn = mark.value <= current
                return (
                  <span
                    key={mark.value}
                    ref={(node) => {
                      if (node) tickRefs.current.set(mark.value, node)
                      else tickRefs.current.delete(mark.value)
                    }}
                    data-on={isOn || undefined}
                    style={{ left: `${pct(mark.value)}%` }}
                    className={cn(
                      "pointer-events-none absolute top-1/2 -ml-0.5 -mt-0.5 size-1 rounded-full transition-colors duration-150",
                      isOn ? "bg-primary-foreground/60" : "bg-foreground/30"
                    )}
                  />
                )
              })}
          </div>

          <div className="pointer-events-none absolute inset-y-0 left-[calc(var(--elastic-thumb)/2)] right-[calc(var(--elastic-thumb)/2)] [container-type:inline-size]">
            <motion.div style={{ x: bubbleX }} className="absolute inset-0">
              <motion.span
                style={
                  {
                    x: over,
                    "--at": bubbleAt,
                  } as MotionStyle
                }
                className="pointer-events-none absolute bottom-[calc(50%+var(--elastic-thumb)/2+10px)] right-0 flex [--edge:calc(var(--elastic-thumb)/2)] [--x:calc(var(--at,0)*1cqw)] [translate:clamp(calc(100%-var(--edge)-var(--x)),50%,calc(100cqw+var(--edge)-var(--x)))_0] pointer-coarse:bottom-[calc(50%+var(--elastic-thumb)/2+20px)]"
              >
                <AnimatePresence>
                  {bubble && (
                    <motion.span
                      key="bubble"
                      aria-hidden="true"
                      style={{ rotate }}
                      initial={reduced ? { opacity: 0 } : bubbleIn}
                      animate={bubbleRest}
                      exit={
                        reduced
                          ? {
                              opacity: 0,
                              transition: { duration: DURATION_INSTANT },
                            }
                          : bubbleOut
                      }
                      transition={
                        reduced ? { duration: DURATION_FAST } : bubbleEnter
                      }
                      className="inline-flex min-h-7 origin-[50%_130%] items-center whitespace-nowrap rounded-full bg-foreground px-3 text-sm font-medium tabular-nums text-background shadow-md"
                    >
                      {text}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
            </motion.div>

            <motion.div style={{ x: thumbX }} className="absolute inset-0">
              <motion.div style={{ x: over }} className="absolute inset-0">
                <motion.div
                  ref={thumbRef}
                  role="slider"
                  data-thumb=""
                  tabIndex={disabled ? -1 : 0}
                  aria-labelledby={labelId}
                  aria-valuemin={min}
                  aria-valuemax={max}
                  aria-valuenow={current}
                  aria-valuetext={text}
                  aria-orientation="horizontal"
                  aria-disabled={disabled || undefined}
                  initial={false}
                  animate={{ scale: dragging ? 1.28 : 1 }}
                  transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
                  onKeyDown={onKeyDown}
                  onBlur={() => setKeyed(false)}
                  className={cn(
                    "pointer-events-auto absolute right-0 top-1/2 box-border size-[var(--elastic-thumb)] translate-x-1/2 -translate-y-1/2 rounded-full border border-border/70 bg-background shadow-md outline-none transition-shadow duration-150 focus-visible:ring-4 focus-visible:ring-ring/40 after:absolute after:-inset-3 after:rounded-[inherit] after:content-['']",
                    disabled
                      ? "cursor-not-allowed"
                      : dragging
                        ? "cursor-grabbing"
                        : "cursor-grab"
                  )}
                />
              </motion.div>
            </motion.div>
          </div>
        </div>

        {endIcon && (
          <motion.span
            style={{ x: endShift }}
            aria-hidden="true"
            className="col-start-3 row-start-1 ml-3 flex text-muted-foreground will-change-transform"
          >
            {endIcon}
          </motion.span>
        )}

        {labelled.length > 0 && (
          <div
            aria-hidden="true"
            className="relative col-start-2 row-start-2 mx-[calc(var(--elastic-thumb)/2)] h-5 text-xs tabular-nums text-muted-foreground"
          >
            {labelled.map((mark) => {
              const isOn = mark.value === current
              const edge =
                mark.value === min
                  ? "start"
                  : mark.value === max
                    ? "end"
                    : undefined
              return (
                <span
                  key={mark.value}
                  data-on={isOn || undefined}
                  data-edge={edge}
                  style={{ left: `${pct(mark.value)}%` }}
                  onClick={() => {
                    if (disabled || mark.value === latest.current) return
                    emit(mark.value)
                    pulse(mark.value, false)
                    onValueCommit?.(mark.value)
                  }}
                  className={cn(
                    "absolute top-0 whitespace-nowrap transition-colors duration-150",
                    edge === "start"
                      ? "[translate:max(-50%,calc(var(--elastic-thumb)/-2))_0]"
                      : edge === "end"
                        ? "[translate:min(-50%,calc(-100%+var(--elastic-thumb)/2))_0]"
                        : "-translate-x-1/2",
                    isOn && "text-foreground",
                    disabled
                      ? "cursor-not-allowed"
                      : "cursor-pointer hover:text-foreground"
                  )}
                >
                  {mark.label}
                </span>
              )
            })}
          </div>
        )}
      </div>

      {name && (
        <input
          type="hidden"
          name={name}
          value={current}
          disabled={disabled}
        />
      )}
    </div>
  )
}

export default ElasticSlider
