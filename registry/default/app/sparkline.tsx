"use client"

import * as React from "react"
import {
  animate,
  motion,
  motionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const
const PAD = 3
const defaultNumberFormat = new Intl.NumberFormat("en", {
  maximumFractionDigits: 2,
})

export type SparklineCurve = "monotone" | "linear" | "step"

type PathPoint = { x: number; y: number } | null
type AnimatedPoint = { x: MotionValue<number>; y: MotionValue<number> }
type PointTarget = { key: string; x: number; y: number }

const round2 = (value: number) => Math.round(value * 100) / 100

function contiguousRuns(points: readonly PathPoint[]) {
  const out: { x: number; y: number }[][] = []
  let run: { x: number; y: number }[] = []
  for (const pt of points) {
    if (pt) run.push(pt)
    else if (run.length) {
      out.push(run)
      run = []
    }
  }
  if (run.length) out.push(run)
  return out
}

function monotoneTangents(run: { x: number; y: number }[]) {
  const n = run.length
  const t = new Array<number>(n).fill(0)
  for (let i = 1; i < n - 1; i++) {
    const h0 = run[i].x - run[i - 1].x
    const h1 = run[i + 1].x - run[i].x
    const s0 = h0 ? (run[i].y - run[i - 1].y) / h0 : 0
    const s1 = h1 ? (run[i + 1].y - run[i].y) / h1 : 0
    const p = h0 + h1 ? (s0 * h1 + s1 * h0) / (h0 + h1) : 0
    t[i] =
      (Math.sign(s0) + Math.sign(s1)) *
      Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p))
  }
  const end = (a: number, b: number, neighbour: number) => {
    const h = run[b].x - run[a].x
    return h ? (3 * (run[b].y - run[a].y)) / h / 2 - neighbour / 2 : neighbour
  }
  t[0] = end(0, 1, t[1])
  t[n - 1] = end(n - 2, n - 1, t[n - 2])
  return t
}

function buildSegment(run: { x: number; y: number }[], curve: SparklineCurve) {
  const [first, ...rest] = run
  let d = `M${round2(first.x)},${round2(first.y)}`
  if (!rest.length) return `${d}h0`
  if (curve === "linear" || run.length === 2) {
    for (const p of rest) d += `L${round2(p.x)},${round2(p.y)}`
    return d
  }
  if (curve === "step") {
    for (let i = 1; i < run.length; i++) {
      const mid = (run[i - 1].x + run[i].x) / 2
      d += `H${round2(mid)}V${round2(run[i].y)}`
    }
    return `${d}H${round2(run[run.length - 1].x)}`
  }
  const t = monotoneTangents(run)
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1]
    const b = run[i]
    const dx = (b.x - a.x) / 3
    d += `C${round2(a.x + dx)},${round2(a.y + dx * t[i - 1])},${round2(b.x - dx)},${round2(b.y - dx * t[i])},${round2(b.x)},${round2(b.y)}`
  }
  return d
}

function buildLinePath(points: readonly PathPoint[], curve: SparklineCurve) {
  return contiguousRuns(points)
    .map((run) => buildSegment(run, curve))
    .join("")
}

function buildAreaPath(
  points: readonly PathPoint[],
  baseline: number,
  curve: SparklineCurve
) {
  return contiguousRuns(points)
    .filter((run) => run.length > 1)
    .map(
      (run) =>
        `${buildSegment(run, curve)}L${round2(run[run.length - 1].x)},${round2(baseline)}L${round2(run[0].x)},${round2(baseline)}Z`
    )
    .join("")
}

function useElementWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [width, setWidth] = React.useState(0)

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWidth(el.clientWidth)
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, width }
}

function useAnimatedPoints(
  targets: PointTarget[],
  reduce: boolean,
  width: number
) {
  const shape = targets.map((t) => t.key).join("\n")
  const create = (prev?: Map<string, AnimatedPoint>) =>
    new Map(
      targets.map((target) => [
        target.key,
        prev?.get(target.key) ?? {
          x: motionValue(target.x),
          y: motionValue(target.y),
        },
      ])
    )

  const [stored, setStored] = React.useState(() => ({
    shape,
    points: create(),
  }))

  let points = stored.points
  if (stored.shape !== shape) {
    points = create(stored.points)
    setStored({ shape, points })
  }

  const lastWidth = React.useRef(width)
  const snapshot = JSON.stringify(targets)

  React.useLayoutEffect(() => {
    const resized = lastWidth.current !== width
    lastWidth.current = width
    const next: PointTarget[] = JSON.parse(snapshot)
    const controls: ReturnType<typeof animate>[] = []
    for (const target of next) {
      const point = points.get(target.key)
      if (!point) continue
      for (const axis of ["x", "y"] as const) {
        if (reduce || resized) point[axis].jump(target[axis])
        else controls.push(animate(point[axis], target[axis], SPRING_LAYOUT))
      }
    }
    return () => {
      for (const control of controls) control.stop()
    }
  }, [snapshot, reduce, points, width])

  return points
}

export interface SparklineProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** Samples in display order. Null values leave a gap. */
  data: readonly (number | null)[]
  /** Optional sample labels shown when inspecting interactively. */
  labels?: readonly string[]
  /** Accessible name for the sparkline. */
  label: string
  /** Bare line or gradient area fill. Default: "area" */
  variant?: "line" | "area"
  /** Curve interpolation style. Default: "monotone" */
  curve?: SparklineCurve
  /** CSS stroke/fill color. Defaults to `var(--brand)`. */
  color?: string
  /** Height in px. Default: 36 */
  height?: number
  /** Line thickness in px. Default: 1.75 */
  strokeWidth?: number
  /** Show percentage delta badge from first to last sample. */
  showDelta?: boolean
  /** Invert positive/negative colors (e.g. latency or error rate). */
  invertDelta?: boolean
  /** Enable hover, touch drag, and keyboard sample inspection. */
  interactive?: boolean
  /** Value formatter for readout and aria summary. */
  formatValue?: (value: number) => string
}

export function Sparkline({
  data,
  labels,
  label,
  variant = "area",
  curve = "monotone",
  color = "var(--brand)",
  height = 36,
  strokeWidth = 1.75,
  showDelta = false,
  invertDelta = false,
  interactive = false,
  formatValue = (v) => defaultNumberFormat.format(v),
  className,
  ...props
}: SparklineProps) {
  const reduce = useReducedMotion() ?? false
  const gradientId = React.useId()
  const tooltipId = React.useId()
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null)
  const [open, setOpen] = React.useState(false)
  const [touching, setTouching] = React.useState(false)

  const active =
    activeIndex !== null && activeIndex < data.length ? activeIndex : null

  const values = data.map((v) =>
    typeof v === "number" && Number.isFinite(v) ? v : null
  )
  const present = values.filter((v): v is number => v !== null)
  const lo = present.length ? Math.min(...present) : 0
  const hi = present.length ? Math.max(...present) : 1
  const range = hi - lo || 1
  const n = values.length
  const x = (i: number) =>
    PAD +
    (n <= 1 ? (width - PAD * 2) / 2 : (i / (n - 1)) * (width - PAD * 2))
  const y = (value: number) =>
    hi === lo
      ? height / 2
      : PAD + ((hi - value) / range) * (height - PAD * 2)

  const targets: PointTarget[] = []
  if (width > 0) {
    targets.push({ key: "baseline", x: 0, y: height })
    values.forEach((value, i) => {
      if (value !== null) {
        targets.push({ key: String(i), x: x(i), y: y(value) })
      }
    })
  }

  const points = useAnimatedPoints(targets, reduce, width)
  const ordered = values.map((value, i) =>
    value === null ? null : (points.get(String(i)) ?? null)
  )
  const baseline = points.get("baseline")
  const motionValues = [
    ...(baseline ? [baseline.y] : []),
    ...ordered.flatMap((pt) => (pt ? [pt.x, pt.y] : [])),
  ]

  const readCoords = (coords: number[]) => {
    let cursor = 1
    return ordered.map((pt) =>
      pt ? { x: coords[cursor++], y: coords[cursor++] } : null
    )
  }

  const lineD = useTransform(motionValues, (c: number[]) =>
    baseline ? buildLinePath(readCoords(c), curve) : ""
  )
  const fillD = useTransform(motionValues, (c: number[]) =>
    baseline ? buildAreaPath(readCoords(c), c[0], curve) : ""
  )

  const firstIndex = values.findIndex((v) => v !== null)
  let lastIndex = -1
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i] !== null) {
      lastIndex = i
      break
    }
  }

  const first = firstIndex >= 0 ? values[firstIndex] : null
  const last = lastIndex >= 0 ? values[lastIndex] : null
  const delta =
    first !== null && last !== null && first !== 0
      ? ((last - first) / Math.abs(first)) * 100
      : null
  const trend =
    delta === null || Math.abs(delta) < 0.05
      ? "flat"
      : delta > 0
        ? "up"
        : "down"
  const tone =
    trend === "flat"
      ? "flat"
      : (trend === "up") !== invertDelta
        ? "good"
        : "bad"

  const inspecting =
    interactive && open && active !== null && values[active] !== null
  const dotIndex = inspecting ? active : lastIndex
  const dotValue = dotIndex >= 0 ? values[dotIndex] : null
  const sampleName = (i: number) => labels?.[i] ?? `Sample ${i + 1}`

  const inspectPointer = (event: React.PointerEvent<HTMLInputElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || n === 0) return
    const fraction = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width)
    )
    const idx = Math.round(fraction * (n - 1))
    setActiveIndex(idx)
    setOpen(true)
  }

  return (
    <div
      data-slot="sparkline"
      className={cn("inline-flex w-full min-w-0 items-center gap-3", className)}
      {...props}
    >
      <div
        ref={ref}
        className="relative min-w-0 flex-1"
        style={{ height, color }}
      >
        <svg
          role="img"
          aria-label={label}
          width={width || undefined}
          height={height}
          className="absolute inset-0 overflow-visible"
        >
          {variant === "area" ? (
            <>
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="currentColor"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="100%"
                    stopColor="currentColor"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <motion.path d={fillD} fill={`url(#${gradientId})`} />
            </>
          ) : null}

          <motion.path
            d={lineD}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {width > 0 && dotValue !== null && dotValue !== undefined ? (
            <motion.circle
              r={inspecting ? 4 : 2.75}
              cx={0}
              cy={0}
              fill="currentColor"
              stroke="var(--background)"
              strokeWidth={inspecting ? 2 : 0}
              initial={false}
              animate={{ x: x(dotIndex), y: y(dotValue) }}
              transition={reduce || touching ? { duration: 0 } : SPRING_LAYOUT}
            />
          ) : null}
        </svg>

        {interactive && present.length > 0 ? (
          <input
            type="range"
            aria-label={`${label}: inspect samples`}
            aria-describedby={inspecting ? tooltipId : undefined}
            min={0}
            max={Math.max(0, n - 1)}
            step={1}
            value={active ?? Math.max(0, lastIndex)}
            onChange={(event) => {
              setActiveIndex(Number(event.target.value))
              setOpen(true)
            }}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") inspectPointer(event)
            }}
            onPointerMove={(event) => {
              if (event.pointerType !== "touch" || event.buttons === 1) {
                inspectPointer(event)
              }
            }}
            onPointerDown={(event) => {
              if (event.pointerType === "touch") setTouching(true)
              inspectPointer(event)
            }}
            onPointerUp={(event) => {
              if (event.pointerType === "touch") setTouching(false)
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") setOpen(false)
            }}
            onBlur={() => setOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false)
            }}
            className="absolute inset-0 m-0 size-full cursor-crosshair touch-pan-y opacity-0 focus-visible:outline-2 focus-visible:outline-ring"
          />
        ) : null}
      </div>

      {interactive && present.length > 0 ? (
        <span
          id={tooltipId}
          className="shrink-0 text-right text-xs leading-tight tabular-nums"
        >
          <span className="block font-mono font-medium text-foreground">
            {dotValue !== null && dotValue !== undefined
              ? formatValue(dotValue)
              : "—"}
          </span>
          <motion.span
            className="block text-[11px] text-muted-foreground"
            initial={false}
            animate={{ opacity: inspecting ? 1 : 0.65 }}
            transition={{ duration: 0.12, ease: EASE_OUT }}
          >
            {inspecting && active !== null
              ? sampleName(active)
              : lastIndex >= 0
                ? sampleName(lastIndex)
                : "\u00a0"}
          </motion.span>
        </span>
      ) : null}

      {showDelta && delta !== null ? (
        <span
          aria-hidden="true"
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums",
            tone === "good" &&
              "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
            tone === "bad" &&
              "bg-destructive/12 text-destructive",
            tone === "flat" && "bg-muted text-muted-foreground"
          )}
        >
          {trend === "up" ? "+" : trend === "down" ? "−" : ""}
          {Math.abs(delta).toFixed(1)}%
        </span>
      ) : null}
    </div>
  )
}
