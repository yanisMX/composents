"use client"

import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react"
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const

const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const

export interface DonutSegment {
  /** Unique key for the segment, used for the active and selected segment. */
  id: string
  /** Name shown in the legend and the ring's center while active. */
  name: string
  /** Any CSS color, such as "var(--brand)" or "oklch(...)". */
  color: string
  /** Nonnegative value. Zero and invalid values are left out of the ring. */
  value: number
}

export type DonutPlacedSegment = DonutSegment & {
  /** Share of the total, from 0 to 1. */
  share: number
  /** Centerline arc path in the 200 x 200 viewBox. */
  path: string
}

export const donutChartMessages = {
  label: "Donut chart",
  total: "Total",
}

export type DonutChartMessages = typeof donutChartMessages

export interface DonutChartProps {
  /** Slices of the ring, each with an id, name, color and value. */
  segments: readonly DonutSegment[]
  /** Ring thickness in viewBox units; the chart is 200 wide. */
  thickness?: number
  /** Degrees of empty space between neighbouring segments. */
  gap?: number
  /** Focused segment, shared by the ring, center, and legend. Controlled. */
  activeId?: string | null
  /** The initially focused segment id when uncontrolled. Default: null */
  defaultActiveId?: string | null
  /** Called with the segment id, or null, when the focused segment changes. */
  onActiveChange?: (id: string | null) => void
  /** Called when a legend item is clicked. */
  onSelect?: (id: string) => void
  /** Marks a legend item as pressed. */
  selectedId?: string | null
  /** Formats values in the center and legend. Default: en-US number format. */
  formatValue?: (value: number) => string
  /** Accessible name for the chart. */
  label?: string
  /** Override any built-in string. */
  labels?: Partial<DonutChartMessages>
  /** Classes merged onto the root element. */
  className?: string
  children?: ReactNode
}

export type DonutChartPlotProps = {
  /** Centered overlay, usually `DonutChartCenter`. */
  children?: ReactNode
  className?: string
}

export type DonutChartCenterProps = {
  /**
   * Custom content for the hole. Receives the focused segment, or null when
   * nothing is focused, and the total. Defaults to a rolling value and caption.
   */
  children?: (segment: DonutPlacedSegment | null, total: number) => ReactNode
  /** Caption under the total when nothing is focused. */
  totalLabel?: ReactNode
  className?: string
}

export type DonutChartLegendProps = {
  /** Extra line under each name, such as terms or a note. */
  renderDetail?: (segment: DonutPlacedSegment) => ReactNode
  /** Trailing value. Defaults to the share and formatted value. */
  renderValue?: (segment: DonutPlacedSegment) => ReactNode
  className?: string
}

const DONUT_SIZE = 200
const CENTER = DONUT_SIZE / 2

const RING_ORIGIN = {
  transformBox: "view-box",
  transformOrigin: `${CENTER}px ${CENTER}px`,
} as const

function point(radius: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180
  return [
    CENTER + radius * Math.sin(radians),
    CENTER - radius * Math.cos(radians),
  ]
}

/**
 * Lays segments clockwise from 12 o'clock as round-capped arcs. Each arc is
 * shortened by the gap plus its own cap, so neighbouring pills keep an even
 * gap. Arcs too small for their caps collapse to a dot.
 */
function buildDonut(
  segments: readonly DonutSegment[],
  {
    radius,
    thickness,
    gap,
  }: { radius: number; thickness: number; gap: number }
) {
  const valid = segments.filter(
    (segment) => Number.isFinite(segment.value) && segment.value > 0
  )
  const total = valid.reduce((sum, segment) => sum + segment.value, 0)
  const capDegrees = (thickness / 2 / radius) * (180 / Math.PI)
  const single = valid.length === 1
  let cursor = 0

  const placed: DonutPlacedSegment[] = valid.map((segment) => {
    const share = total ? segment.value / total : 0
    const sweep = share * 360
    const inset = single ? 0 : gap / 2 + capDegrees
    const start = cursor + inset
    const end = Math.max(start + 0.01, cursor + sweep - inset)
    cursor += sweep

    let path: string
    if (single) {
      const [x1, y1] = point(radius, 0)
      const [x2, y2] = point(radius, 180)
      path = `M ${x1} ${y1} A ${radius} ${radius} 0 1 1 ${x2} ${y2} A ${radius} ${radius} 0 1 1 ${x1} ${y1}`
    } else {
      const [x1, y1] = point(radius, start)
      const [x2, y2] = point(radius, end)
      path = `M ${x1} ${y1} A ${radius} ${radius} 0 ${end - start > 180 ? 1 : 0} 1 ${x2} ${y2}`
    }

    return { ...segment, share, path }
  })

  return { placed, total }
}

function useHoverCapable() {
  const [canHover, setCanHover] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () => setCanHover(mq.matches)
    update()
    mq.addEventListener?.("change", update)
    return () => mq.removeEventListener?.("change", update)
  }, [])

  return canHover
}

type GlyphMotionContext = {
  direction: "up" | "down"
  reduceMotion: boolean
}

const GLYPH_VARIANTS = {
  enter: ({ direction, reduceMotion }: GlyphMotionContext) => ({
    opacity: 0,
    transform: reduceMotion
      ? "none"
      : `translateY(${direction === "up" ? "45%" : "-45%"})`,
  }),
  visible: {
    opacity: 1,
    transform: "translateY(0%)",
  },
  exit: ({ direction, reduceMotion }: GlyphMotionContext) => ({
    opacity: 0,
    transform: reduceMotion
      ? "none"
      : `translateY(${direction === "up" ? "-45%" : "45%"})`,
  }),
}

function DigitRoll({
  value,
  direction = "up",
  reduceMotion,
}: {
  value: string
  direction?: "up" | "down"
  reduceMotion: boolean
}) {
  const motionContext: GlyphMotionContext = { direction, reduceMotion }
  const glyphs = Array.from(value, (character, position) => ({
    character,
    id: `glyph-${position}`,
    position,
  }))

  return (
    <span className="inline-flex items-baseline whitespace-nowrap">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {glyphs.map(({ character, id, position }) => {
          if (character === " ") {
            return <span key={id} className="inline-block w-[0.7ch]" />
          }

          return (
            <span
              key={id}
              className={cn(
                "relative inline-block h-[1.1em] shrink-0 leading-[1.1em] [clip-path:inset(0)]",
                /\d/.test(character) && "w-[1ch] text-center"
              )}
            >
              <span className="invisible">{character}</span>
              <AnimatePresence initial={false} custom={motionContext}>
                <motion.span
                  key={`${id}-${character}`}
                  custom={motionContext}
                  variants={GLYPH_VARIANTS}
                  initial="enter"
                  animate="visible"
                  exit="exit"
                  transition={{
                    duration: reduceMotion ? 0.12 : 0.18,
                    delay: reduceMotion ? 0 : position * 0.006,
                    ease: EASE_OUT,
                  }}
                  className="absolute inset-0 flex items-center justify-center leading-none"
                >
                  {character}
                </motion.span>
              </AnimatePresence>
            </span>
          )
        })}
      </span>
    </span>
  )
}

const defaultFormat = (value: number) => value.toLocaleString("en-US")

function useDonutModel({
  segments,
  thickness = 22,
  gap = 3,
  activeId,
  defaultActiveId = null,
  onActiveChange,
  onSelect,
  selectedId = null,
  formatValue = defaultFormat,
  label,
  labels,
}: DonutChartProps) {
  const reduce = useReducedMotion() ?? false
  const canHover = useHoverCapable()
  const radius = 100 - thickness / 2 - 8
  const { placed, total } = buildDonut(segments, { radius, thickness, gap })

  const [internal, setInternal] = useState(defaultActiveId)
  const raw = activeId === undefined ? internal : activeId
  // Resolve during render by id; a segment that left the data clears focus.
  const active =
    raw !== null && placed.some((segment) => segment.id === raw) ? raw : null

  const latest = useRef({ controlled: activeId !== undefined, onActiveChange })
  useLayoutEffect(() => {
    latest.current = { controlled: activeId !== undefined, onActiveChange }
  })

  const setActive = useCallback((id: string | null) => {
    if (!latest.current.controlled) setInternal(id)
    latest.current.onActiveChange?.(id)
  }, [])

  const totalText = labels?.total ?? donutChartMessages.total

  return {
    placed,
    total,
    radius,
    thickness,
    active,
    setActive,
    onSelect,
    selectedId,
    formatValue,
    label: label ?? labels?.label ?? donutChartMessages.label,
    totalText,
    reduce,
    canHover,
  }
}

type DonutModel = ReturnType<typeof useDonutModel>
const DonutContext = createContext<DonutModel | null>(null)

export function useDonutChart() {
  const model = useContext(DonutContext)
  if (!model) {
    throw new Error("Donut chart parts must be rendered inside DonutChart.")
  }
  return model
}

export function DonutChartPlot({ children, className }: DonutChartPlotProps) {
  const {
    placed,
    radius,
    thickness,
    active,
    setActive,
    label,
    reduce,
    canHover,
  } = useDonutChart()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const shown = reduce || inView
  // Stagger segments only for the first sweep, not when emphasis clears.
  const [entered, setEntered] = useState(false)

  return (
    <div
      ref={ref}
      className={cn("relative mx-auto aspect-square w-full max-w-64", className)}
    >
      <svg
        viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`}
        role="img"
        aria-label={label}
        className="size-full overflow-visible"
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={radius}
          fill="none"
          strokeWidth={thickness}
          className="stroke-muted"
          opacity={0.6}
        />
        <motion.g
          style={RING_ORIGIN}
          initial={reduce ? false : { rotate: -90, scale: 0.88, opacity: 0 }}
          animate={shown ? { rotate: 0, scale: 1, opacity: 1 } : undefined}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          onAnimationComplete={() => setEntered(true)}
        >
          {placed.map((segment, index) => {
            const focused = active === segment.id
            const dimmed = active !== null && !focused
            return (
              <motion.path
                key={segment.id}
                d={segment.path}
                fill="none"
                stroke={segment.color}
                strokeWidth={thickness}
                strokeLinecap="round"
                style={RING_ORIGIN}
                initial={reduce ? false : { opacity: 0 }}
                animate={
                  shown
                    ? { opacity: dimmed ? 0.3 : 1, scale: focused ? 1.05 : 1 }
                    : undefined
                }
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        opacity: {
                          duration: 0.4,
                          ease: EASE_OUT,
                          delay: entered ? 0 : 0.15 + index * 0.06,
                        },
                        scale: SPRING_LAYOUT,
                      }
                }
                pointerEvents="none"
                aria-hidden="true"
              />
            )
          })}
        </motion.g>
        {/* Static, slightly wider hit arcs own hover so a popping segment never
            slides out from under the pointer. */}
        <g>
          {placed.map((segment) => (
            <path
              key={segment.id}
              d={segment.path}
              fill="none"
              stroke="transparent"
              strokeWidth={thickness + 8}
              strokeLinecap="round"
              pointerEvents={shown ? "stroke" : "none"}
              className="cursor-pointer"
              onPointerEnter={canHover ? () => setActive(segment.id) : undefined}
              onPointerLeave={canHover ? () => setActive(null) : undefined}
            />
          ))}
        </g>
      </svg>
      {children ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-center">
          {children}
        </div>
      ) : null}
    </div>
  )
}

export function DonutChartCenter({
  children,
  totalLabel,
  className,
}: DonutChartCenterProps) {
  const { placed, active, total, formatValue, reduce, totalText } =
    useDonutChart()
  const segment = placed.find((item) => item.id === active) ?? null
  const value = segment?.value ?? total

  // Roll digits in the direction the value moved, adjusted during render.
  const [previous, setPrevious] = useState(value)
  const [direction, setDirection] = useState<"up" | "down">("up")
  if (value !== previous) {
    setPrevious(value)
    setDirection(value > previous ? "up" : "down")
  }

  if (children) {
    return (
      <div aria-live="polite" className={cn("relative max-w-[56%]", className)}>
        {children(segment, total)}
      </div>
    )
  }

  return (
    <div aria-live="polite" className={cn("relative max-w-[56%]", className)}>
      <p className="text-2xl font-medium tracking-tight text-foreground tabular-nums">
        <DigitRoll
          value={formatValue(value)}
          direction={direction}
          reduceMotion={reduce}
        />
      </p>
      <div className="relative mt-1 h-4 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            key={segment?.id ?? "total"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: "0%" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: "-100%" }}
            transition={{ duration: reduce ? 0.12 : 0.22, ease: EASE_OUT }}
            className="flex items-center justify-center gap-1.5 whitespace-nowrap text-xs leading-4 text-muted-foreground"
          >
            {segment ? (
              <>
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: segment.color }}
                />
                <span className="truncate">
                  {segment.name} · {(segment.share * 100).toFixed(1)}%
                </span>
              </>
            ) : totalLabel === undefined ? (
              totalText
            ) : (
              totalLabel
            )}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

/**
 * Legend rows share focus with the ring: hovering or focusing a row pops its
 * segment, and arrow keys move between rows. Each row carries a share bar.
 */
export function DonutChartLegend({
  renderDetail,
  renderValue,
  className,
}: DonutChartLegendProps) {
  const {
    placed,
    active,
    setActive,
    onSelect,
    selectedId,
    formatValue,
    reduce,
    canHover,
  } = useDonutChart()

  return (
    <ul className={cn("space-y-1", className)}>
      {placed.map((segment, index) => {
        const focused = active === segment.id
        return (
          <li key={segment.id}>
            <button
              type="button"
              data-donut-legend
              aria-pressed={onSelect ? selectedId === segment.id : undefined}
              onClick={() => onSelect?.(segment.id)}
              onPointerEnter={
                canHover ? () => setActive(segment.id) : undefined
              }
              onPointerLeave={canHover ? () => setActive(null) : undefined}
              onFocus={() => setActive(segment.id)}
              onBlur={() => setActive(null)}
              onKeyDown={(event) => {
                const step =
                  event.key === "ArrowDown"
                    ? 1
                    : event.key === "ArrowUp"
                      ? -1
                      : 0
                if (!step) return
                event.preventDefault()
                const rows = event.currentTarget
                  .closest("ul")
                  ?.querySelectorAll<HTMLButtonElement>("[data-donut-legend]")
                rows?.[(index + step + placed.length) % placed.length]?.focus()
              }}
              className={cn(
                "w-full cursor-pointer rounded-xl px-3 py-2 text-left text-foreground outline-none transition-colors duration-150",
                "focus-visible:ring-2 focus-visible:ring-ring",
                focused ? "bg-muted" : "hover:bg-muted/60",
                selectedId === segment.id && "ring-1 ring-border"
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: segment.color }}
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {segment.name}
                </span>
                <span className="shrink-0 text-right text-sm tabular-nums">
                  {renderValue ? (
                    renderValue(segment)
                  ) : (
                    <>
                      <span className="font-medium">
                        {(segment.share * 100).toFixed(1)}%
                      </span>
                      <span className="ml-2 text-muted-foreground">
                        {formatValue(segment.value)}
                      </span>
                    </>
                  )}
                </span>
              </span>
              {renderDetail ? (
                <span className="mt-0.5 block pl-5.5 text-xs text-muted-foreground">
                  {renderDetail(segment)}
                </span>
              ) : null}
              <span
                aria-hidden="true"
                className="mt-2 ml-5.5 block h-1 overflow-hidden rounded-full bg-muted"
              >
                <motion.span
                  className="block h-full origin-left rounded-full"
                  style={{ backgroundColor: segment.color }}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: segment.share }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { ...SPRING_LAYOUT, delay: 0.2 + index * 0.06 }
                  }
                />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * A ring of rounded segments with a linked center readout and legend.
 */
export function DonutChart({
  className,
  children,
  ...props
}: DonutChartProps) {
  const model = useDonutModel(props)

  return (
    <DonutContext.Provider value={model}>
      <div data-slot="donut-chart" className={cn("w-full", className)}>
        {children ?? (
          <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,16rem)_1fr]">
            <DonutChartPlot>
              <DonutChartCenter />
            </DonutChartPlot>
            <DonutChartLegend />
          </div>
        )}
      </div>
    </DonutContext.Provider>
  )
}
