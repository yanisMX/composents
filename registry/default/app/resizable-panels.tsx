// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  motionValue,
  useReducedMotion,
  useTransform,
} from "motion/react"
import type {
  AnimationPlaybackControls,
  MotionValue,
  TargetAndTransition,
} from "motion/react"
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GripHorizontal,
  GripVertical,
} from "lucide-react"

import { cn } from "@/lib/utils"

export type ResizableDirection = "horizontal" | "vertical"

export interface ResizablePanelProps {
  /** Optional stable id used for ARIA `aria-controls`. */
  id?: string
  /** Accessible label for this pane. */
  label?: string
  /** Initial size percentage (0-100). Panels without defaultSize share the remaining space evenly. */
  defaultSize?: number
  /** Minimum size percentage (0-100). Defaults to 10. */
  minSize?: number
  /** Maximum size percentage (0-100). Defaults to 100. */
  maxSize?: number
  /** Allows dragging past minSize (or pressing Enter on the handle) to collapse the pane to 0%. */
  collapsible?: boolean
  defaultCollapsed?: boolean
  className?: string
  children?: React.ReactNode
}

export interface ResizableHandleProps {
  /** Renders a subtle visible grip icon inside the divider. */
  withHandle?: boolean
  className?: string
}

export interface ResizablePanelGroupProps
  extends React.ComponentPropsWithoutRef<"div"> {
  direction?: ResizableDirection
  label?: string
  onLayout?: (sizes: number[]) => void
  onLayoutChange?: (sizes: number[]) => void
}

type CollapseMode = "open" | "before" | "after"

interface PanelSpec {
  id: string
  label: string
  defaultSize: number
  minSize: number
  maxSize: number
  collapsible: boolean
  defaultCollapsed: boolean
}

interface DragState {
  handle: number
  pointerId: number
  startPos: number
  axisSize: number
  a0: number
  b0: number
  pair: number
  lo: number
  hi: number
  mode: CollapseMode
  startMode: CollapseMode
  moved: boolean
  catching: boolean
  samples: Array<[number, number]>
}

interface GroupContextValue {
  direction: ResizableDirection
  specs: PanelSpec[]
  sizes: MotionValue<number>[]
  fades: MotionValue<number>[]
  collapsed: boolean[]
  shares: number[]
  resizing: number | null
  reduced: boolean
  limitsFor: (
    handle: number,
    a: number,
    b: number
  ) => { pair: number; lo: number; hi: number }
  onHandlePointerDown: (
    handle: number,
    event: React.PointerEvent<HTMLDivElement>
  ) => void
  onHandlePointerMove: (event: React.PointerEvent<HTMLDivElement>) => void
  onHandlePointerUp: (
    event: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean
  ) => void
  onHandleKeyDown: (
    handle: number,
    event: React.KeyboardEvent<HTMLDivElement>
  ) => void
  onHandleDoubleClick: () => void
}

const GroupContext = React.createContext<GroupContextValue | null>(null)
const PanelIndexContext = React.createContext<number>(-1)
const HandleIndexContext = React.createContext<number>(-1)

const DEFAULT_MIN_PCT = 10
const STRETCH_PCT = 8
const KEYBOARD_STEP = 4
const KEYBOARD_BIG_STEP = 12

type SpringConfig = {
  type: "spring"
  stiffness: number
  damping: number
  mass: number
}

const smoothSpring: SpringConfig = {
  type: "spring",
  stiffness: 360,
  damping: 34,
  mass: 0.9,
}

const snappySpring: SpringConfig = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.75,
}

const tabHidden: TargetAndTransition = {
  opacity: 0,
  scale: 0.65,
}

const tabVisible: TargetAndTransition = {
  opacity: 1,
  scale: 1,
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function rubber(overshoot: number) {
  return (overshoot * STRETCH_PCT * 0.55) / (STRETCH_PCT + 0.55 * overshoot)
}

function rubberBand(value: number, lo: number, hi: number) {
  if (value < lo) return lo - rubber(lo - value)
  if (value > hi) return hi + rubber(value - hi)
  return value
}

function collapseThreshold(minPct: number) {
  return minPct * 0.5
}

function projectVelocity(velocityPctPerSec: number) {
  return velocityPctPerSec * 0.12
}

function normalizeShares(values: number[]) {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0)
  if (total <= 0) {
    return values.map(() => (values.length > 0 ? 100 / values.length : 0))
  }
  return values.map((v) => (Math.max(0, v) / total) * 100)
}

function velocityOf(samples: Array<[number, number]>, now: number) {
  const recent = samples.filter(([time]) => now - time <= 90)
  const first = recent[0]
  const last = recent[recent.length - 1]
  if (!first || !last || recent.length < 2 || now - last[0] > 50) return 0
  const [firstTime, firstPos] = first
  const [lastTime, lastPos] = last
  return lastTime > firstTime
    ? (lastPos - firstPos) / ((lastTime - firstTime) / 1000)
    : 0
}

function flattenChildren(nodes: React.ReactNode): React.ReactNode[] {
  const result: React.ReactNode[] = []
  React.Children.forEach(nodes, (child) => {
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      result.push(...flattenChildren(child.props.children))
    } else if (child !== null && child !== undefined && typeof child !== "boolean") {
      result.push(child)
    }
  })
  return result
}

function ResizablePanel({
  className,
  children,
}: ResizablePanelProps) {
  const ctx = React.useContext(GroupContext)
  const index = React.useContext(PanelIndexContext)

  if (!ctx || index < 0) {
    return <div className={className}>{children}</div>
  }

  const spec = ctx.specs[index]!
  const sizeValue = ctx.sizes[index]!
  const fadeValue = ctx.fades[index]!
  const isCollapsed = ctx.collapsed[index] ?? false
  const isHorizontal = ctx.direction === "horizontal"

  return (
    <ResizablePanelInner
      spec={spec}
      sizeValue={sizeValue}
      fadeValue={fadeValue}
      isCollapsed={isCollapsed}
      isHorizontal={isHorizontal}
      isResizing={ctx.resizing !== null}
      className={className}
    >
      {children}
    </ResizablePanelInner>
  )
}

interface ResizablePanelInnerProps {
  spec: PanelSpec
  sizeValue: MotionValue<number>
  fadeValue: MotionValue<number>
  isCollapsed: boolean
  isHorizontal: boolean
  isResizing: boolean
  className?: string
  children?: React.ReactNode
}

function ResizablePanelInner({
  spec,
  sizeValue,
  fadeValue,
  isCollapsed,
  isHorizontal,
  isResizing,
  className,
  children,
}: ResizablePanelInnerProps) {
  const grow = useTransform(sizeValue, (v) => Math.max(0, v))

  return (
    <motion.div
      id={spec.id}
      data-slot="resizable-panel"
      data-collapsed={isCollapsed ? "" : undefined}
      style={{ flexGrow: grow, flexShrink: 1, flexBasis: 0 }}
      className={cn(
        "relative flex min-h-0 min-w-0 overflow-hidden",
        isHorizontal ? "h-full" : "w-full",
        className
      )}
    >
      <motion.div
        style={{ opacity: fadeValue }}
        inert={isCollapsed}
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col",
          isResizing && "pointer-events-none"
        )}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

function ResizableHandle({
  withHandle = false,
  className,
}: ResizableHandleProps) {
  const ctx = React.useContext(GroupContext)
  const handle = React.useContext(HandleIndexContext)

  if (!ctx || handle < 0 || handle + 1 >= ctx.specs.length) {
    return null
  }

  const before = ctx.specs[handle]!
  const after = ctx.specs[handle + 1]!
  const isHorizontal = ctx.direction === "horizontal"
  const mode: CollapseMode = ctx.collapsed[handle]
    ? "before"
    : ctx.collapsed[handle + 1]
      ? "after"
      : "open"
  const active = ctx.resizing === handle
  const now = Math.round(ctx.shares[handle] ?? before.defaultSize)
  const pairBounds = ctx.limitsFor(
    handle,
    ctx.shares[handle] ?? before.defaultSize,
    ctx.shares[handle + 1] ?? after.defaultSize
  )
  const minVal = Math.round(pairBounds.lo)
  const maxVal = Math.round(pairBounds.hi)
  const hiddenLabel =
    mode === "before" ? before.label : mode === "after" ? after.label : null

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={isHorizontal ? "vertical" : "horizontal"}
      aria-controls={before.id}
      aria-label={`Resize ${before.label} and ${after.label}`}
      aria-valuenow={now}
      aria-valuemin={Math.min(minVal, now)}
      aria-valuemax={Math.max(maxVal, now)}
      aria-valuetext={
        hiddenLabel
          ? `${hiddenLabel} collapsed, press Enter to expand`
          : `${now}%`
      }
      data-slot="resizable-handle"
      data-panel-group-direction={ctx.direction}
      data-active={active ? "" : undefined}
      data-collapsed={mode === "open" ? undefined : mode}
      onPointerDown={(event) => ctx.onHandlePointerDown(handle, event)}
      onPointerMove={ctx.onHandlePointerMove}
      onPointerUp={(event) => ctx.onHandlePointerUp(event, false)}
      onPointerCancel={(event) => ctx.onHandlePointerUp(event, true)}
      onKeyDown={(event) => ctx.onHandleKeyDown(handle, event)}
      onDoubleClick={ctx.onHandleDoubleClick}
      className={cn(
        "group/handle relative z-10 flex shrink-0 items-center justify-center bg-border transition-colors outline-none select-none touch-none focus-visible:ring-2 focus-visible:ring-ring",
        isHorizontal
          ? "w-px cursor-col-resize before:absolute before:inset-y-0 before:-inset-x-1.5 before:content-['']"
          : "h-px cursor-row-resize before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-['']",
        mode !== "open"
          ? "cursor-pointer bg-transparent"
          : "hover:bg-foreground/35 data-[active]:bg-foreground/60",
        className
      )}
    >
      {mode === "open" && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none flex items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-all duration-150",
            withHandle
              ? "opacity-100"
              : "opacity-0 group-hover/handle:opacity-100 group-focus-visible/handle:opacity-100 group-data-[active]/handle:opacity-100",
            isHorizontal ? "h-8 w-3.5" : "h-3.5 w-8",
            active && "border-foreground/40 text-foreground"
          )}
        >
          {isHorizontal ? (
            <GripVertical className="size-2.5" />
          ) : (
            <GripHorizontal className="size-2.5" />
          )}
        </span>
      )}

      <AnimatePresence initial={false}>
        {mode !== "open" && (
          <motion.span
            key={mode}
            aria-hidden="true"
            initial={ctx.reduced ? { opacity: 0 } : tabHidden}
            animate={tabVisible}
            exit={
              ctx.reduced
                ? { opacity: 0, transition: { duration: 0.08 } }
                : { ...tabHidden, transition: { duration: 0.12 } }
            }
            transition={ctx.reduced ? { duration: 0.08 } : snappySpring}
            className={cn(
              "pointer-events-none absolute z-20 flex items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors group-hover/handle:border-foreground/40 group-hover/handle:text-foreground",
              isHorizontal
                ? cn(
                    "top-1/2 h-9 w-4.5 -translate-y-1/2",
                    mode === "before" ? "left-1.5" : "right-1.5"
                  )
                : cn(
                    "left-1/2 h-4.5 w-9 -translate-x-1/2",
                    mode === "before" ? "top-1.5" : "bottom-1.5"
                  )
            )}
          >
            {isHorizontal ? (
              mode === "before" ? (
                <ChevronRight className="size-3.5" />
              ) : (
                <ChevronLeft className="size-3.5" />
              )
            ) : mode === "before" ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronUp className="size-3.5" />
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}

function ResizablePanelGroup({
  direction = "horizontal",
  label = "Resizable panels",
  onLayout,
  onLayoutChange,
  className,
  children,
  ...props
}: ResizablePanelGroupProps) {
  const baseId = React.useId()
  const reduced = useReducedMotion() ?? false
  const flatChildren = flattenChildren(children)

  // Discover ResizablePanel configs in render order
  const rawPanelProps: ResizablePanelProps[] = []
  for (const child of flatChildren) {
    if (
      React.isValidElement<ResizablePanelProps>(child) &&
      child.type === ResizablePanel
    ) {
      rawPanelProps.push(child.props)
    }
  }

  const specifiedTotal = rawPanelProps.reduce(
    (sum, p) => sum + (p.defaultSize ?? 0),
    0
  )
  const unspecifiedCount = rawPanelProps.filter(
    (p) => p.defaultSize === undefined
  ).length
  const remainingShare =
    unspecifiedCount > 0 ? Math.max(10, 100 - specifiedTotal) / unspecifiedCount : 0

  const specs: PanelSpec[] = rawPanelProps.map((p, index) => ({
    id: p.id ?? `${baseId}-panel-${index}`,
    label: p.label ?? `Panel ${index + 1}`,
    defaultSize: p.defaultSize ?? remainingShare,
    minSize: p.minSize ?? DEFAULT_MIN_PCT,
    maxSize: p.maxSize ?? 100,
    collapsible: Boolean(p.collapsible),
    defaultCollapsed: Boolean(p.collapsible && p.defaultCollapsed),
  }))

  const count = specs.length

  const initialShares = normalizeShares(
    specs.map((spec) => (spec.defaultCollapsed ? 0 : spec.defaultSize))
  )

  const sizesRef = React.useRef<MotionValue<number>[]>([])
  const fadesRef = React.useRef<MotionValue<number>[]>([])
  if (sizesRef.current.length !== count) {
    sizesRef.current = specs.map((_, i) => motionValue(initialShares[i] ?? 0))
    fadesRef.current = specs.map((spec) =>
      motionValue(spec.defaultCollapsed ? 0 : 1)
    )
  }

  const sizes = sizesRef.current
  const fades = fadesRef.current

  const [collapsed, setCollapsed] = React.useState<boolean[]>(() =>
    specs.map((spec) => spec.defaultCollapsed)
  )
  const [shares, setShares] = React.useState<number[]>(initialShares)
  const [resizing, setResizing] = React.useState<number | null>(null)

  const groupRef = React.useRef<HTMLDivElement>(null)
  const restoreSizesRef = React.useRef<Array<number | null>>(
    specs.map(() => null)
  )
  const runningRef = React.useRef<AnimationPlaybackControls[]>([])
  const tokenRef = React.useRef(0)
  const goalsRef = React.useRef<number[] | null>(null)
  const dragRef = React.useRef<DragState | null>(null)

  const minKey = specs.map((s) => s.minSize).join(",")
  React.useEffect(() => {
    const mins = minKey.split(",").map(Number)
    const unsubs = sizes.map((mv, idx) =>
      mv.on("change", (val) => {
        const min = Math.max(1, mins[idx] ?? DEFAULT_MIN_PCT)
        fades[idx]?.set(clamp(val / min, 0, 1))
      })
    )
    return () => unsubs.forEach((unsub) => unsub())
  }, [fades, minKey, sizes])

  const emitLayout = React.useCallback(
    (nextShares: number[]) => {
      onLayout?.(nextShares)
      onLayoutChange?.(nextShares)
    },
    [onLayout, onLayoutChange]
  )

  const stopAnimations = React.useCallback(() => {
    tokenRef.current += 1
    runningRef.current.forEach((ctrl) => ctrl.stop())
    runningRef.current = []
  }, [])

  const limitsFor = React.useCallback(
    (handle: number, a: number, b: number) => {
      const before = specs[handle]
      const after = specs[handle + 1]
      const pair = a + b
      if (!before || !after) return { pair, lo: 0, hi: pair }
      let lo = Math.max(before.minSize, pair - after.maxSize)
      let hi = Math.min(before.maxSize, pair - after.minSize)
      if (lo > hi) {
        lo = hi = clamp((lo + hi) / 2, 0, pair)
      }
      return {
        pair,
        lo: clamp(lo, 0, pair),
        hi: clamp(hi, 0, pair),
      }
    },
    [specs]
  )

  const resolveBoundary = React.useCallback(
    (
      handle: number,
      raw: number,
      pair: number,
      lo: number,
      hi: number
    ): { mode: CollapseMode; size: number } => {
      const before = specs[handle]!
      const after = specs[handle + 1]!
      if (before.collapsible && raw < collapseThreshold(before.minSize)) {
        return { mode: "before", size: 0 }
      }
      if (after.collapsible && pair - raw < collapseThreshold(after.minSize)) {
        return { mode: "after", size: pair }
      }
      return { mode: "open", size: rubberBand(raw, lo, hi) }
    },
    [specs]
  )

  const setCollapsedPair = React.useCallback(
    (handle: number, mode: CollapseMode) => {
      setCollapsed((current) =>
        current.map((val, idx) =>
          idx === handle
            ? mode === "before"
            : idx === handle + 1
              ? mode === "after"
              : val
        )
      )
    },
    []
  )

  const rememberRestoreSize = React.useCallback(
    (handle: number, a: number, b: number, mode: CollapseMode) => {
      if (mode === "before" && a > 0) restoreSizesRef.current[handle] = a
      if (mode === "after" && b > 0) restoreSizesRef.current[handle + 1] = b
    },
    []
  )

  const commit = React.useCallback(() => {
    const next = normalizeShares(sizes.map((mv) => mv.get()))
    setShares(next)
    emitLayout(next)
  }, [emitLayout, sizes])

  const glide = React.useCallback(
    (targets: Array<number | null>, transition: SpringConfig = smoothSpring) => {
      const mine = tokenRef.current
      const finals = targets.map((t, i) => t ?? sizes[i]!.get())
      goalsRef.current = finals
      setShares(normalizeShares(finals))

      const moving = targets.flatMap((t, i) =>
        t === null || Math.abs(t - sizes[i]!.get()) < 0.01
          ? []
          : [[i, t] as const]
      )
      let pending = moving.length
      const done = () => {
        if (tokenRef.current === mine) commit()
      }
      if (reduced || pending === 0) {
        moving.forEach(([i, target]) => sizes[i]!.jump(target))
        done()
        return
      }
      runningRef.current = moving.map(([i, target]) =>
        animate(sizes[i]!, target, {
          ...transition,
          onComplete: () => {
            pending -= 1
            if (pending === 0) done()
          },
        })
      )
    },
    [commit, reduced, sizes]
  )

  const moveBoundary = React.useCallback(
    (current: DragState, targetA: number) => {
      const mvA = sizes[current.handle]!
      const mvB = sizes[current.handle + 1]!
      if (current.catching && !reduced) {
        if (Math.abs(mvA.get() - targetA) < 0.4) {
          current.catching = false
          runningRef.current.forEach((ctrl) => ctrl.stop())
          runningRef.current = []
        } else {
          runningRef.current = [
            animate(mvA, targetA, smoothSpring),
            animate(mvB, current.pair - targetA, smoothSpring),
          ]
          return
        }
      }
      mvA.set(targetA)
      mvB.set(current.pair - targetA)
    },
    [reduced, sizes]
  )

  const restore = React.useCallback(
    (handle: number, side: CollapseMode) => {
      stopAnimations()
      const a0 = sizes[handle]!.get()
      const b0 = sizes[handle + 1]!.get()
      const { pair, lo, hi } = limitsFor(handle, a0, b0)
      const targetA =
        side === "before"
          ? clamp(
              restoreSizesRef.current[handle] ?? specs[handle]!.minSize,
              lo,
              hi
            )
          : clamp(
              pair -
                (restoreSizesRef.current[handle + 1] ??
                  specs[handle + 1]!.minSize),
              lo,
              hi
            )
      setCollapsedPair(handle, "open")
      glide(
        sizes.map((_, idx) =>
          idx === handle ? targetA : idx === handle + 1 ? pair - targetA : null
        )
      )
    },
    [glide, limitsFor, setCollapsedPair, sizes, specs, stopAnimations]
  )

  const collapse = React.useCallback(
    (handle: number, side: CollapseMode) => {
      stopAnimations()
      const a0 = sizes[handle]!.get()
      const b0 = sizes[handle + 1]!.get()
      const pair = a0 + b0
      rememberRestoreSize(handle, a0, b0, side)
      setCollapsedPair(handle, side)
      glide(
        sizes.map((_, idx) =>
          idx === handle
            ? side === "before"
              ? 0
              : pair
            : idx === handle + 1
              ? side === "before"
                ? pair
                : 0
              : null
        )
      )
    },
    [glide, rememberRestoreSize, setCollapsedPair, sizes, stopAnimations]
  )

  const resetLayout = React.useCallback(() => {
    stopAnimations()
    const defaults = normalizeShares(
      specs.map((spec) => (spec.defaultCollapsed ? 0 : spec.defaultSize))
    )
    setCollapsed(specs.map((spec) => spec.defaultCollapsed))
    glide(defaults)
  }, [glide, specs, stopAnimations])

  const onHandlePointerDown = React.useCallback(
    (handle: number, event: React.PointerEvent<HTMLDivElement>) => {
      if (dragRef.current || (event.pointerType === "mouse" && event.button !== 0)) {
        return
      }
      const group = groupRef.current
      if (!group) return
      const rect = group.getBoundingClientRect()
      const axisSize = direction === "horizontal" ? rect.width : rect.height
      if (axisSize <= 0) return

      stopAnimations()
      const a0 = sizes[handle]!.get()
      const b0 = sizes[handle + 1]!.get()
      const { pair, lo, hi } = limitsFor(handle, a0, b0)
      const mode: CollapseMode = collapsed[handle]
        ? "before"
        : collapsed[handle + 1]
          ? "after"
          : "open"
      const pos = direction === "horizontal" ? event.clientX : event.clientY
      event.currentTarget.setPointerCapture(event.pointerId)

      dragRef.current = {
        handle,
        pointerId: event.pointerId,
        startPos: pos,
        axisSize,
        a0,
        b0,
        pair,
        lo,
        hi,
        mode,
        startMode: mode,
        moved: false,
        catching: false,
        samples: [[event.timeStamp, pos]],
      }
    },
    [collapsed, direction, limitsFor, sizes, stopAnimations]
  )

  const onHandlePointerMove = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const current = dragRef.current
      if (!current || current.pointerId !== event.pointerId) return
      const pos = direction === "horizontal" ? event.clientX : event.clientY
      const deltaPx = pos - current.startPos
      if (!current.moved) {
        if (Math.abs(deltaPx) < 2) return
        current.moved = true
        setResizing(current.handle)
      }
      const deltaPct = (deltaPx / current.axisSize) * 100
      const next = resolveBoundary(
        current.handle,
        current.a0 + deltaPct,
        current.pair,
        current.lo,
        current.hi
      )
      if (next.mode !== current.mode) {
        current.mode = next.mode
        current.catching = true
      }
      moveBoundary(current, next.size)
      current.samples.push([event.timeStamp, pos])
      if (current.samples.length > 16) current.samples.shift()
    },
    [direction, moveBoundary, resolveBoundary]
  )

  const onHandlePointerUp = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const current = dragRef.current
      if (!current || current.pointerId !== event.pointerId) return
      dragRef.current = null
      setResizing(null)

      const { handle, pair, lo, hi } = current
      if (!current.moved) {
        if (current.startMode !== "open" && !cancelled) {
          restore(handle, current.startMode)
        } else {
          commit()
        }
        return
      }

      const pos = direction === "horizontal" ? event.clientX : event.clientY
      const raw = current.a0 + ((pos - current.startPos) / current.axisSize) * 100
      const velocityPx = cancelled
        ? 0
        : velocityOf(current.samples, event.timeStamp)
      const velocityPct = (velocityPx / current.axisSize) * 100
      const flung = resolveBoundary(
        handle,
        raw + projectVelocity(velocityPct),
        pair,
        lo,
        hi
      )
      const mode: CollapseMode = cancelled
        ? current.startMode
        : flung.mode !== "open"
          ? flung.mode
          : "open"
      const targetA =
        mode === "before"
          ? 0
          : mode === "after"
            ? pair
            : cancelled
              ? current.a0
              : clamp(raw, lo, hi)

      rememberRestoreSize(handle, current.a0, current.b0, mode)
      setCollapsedPair(handle, mode)
      glide(
        sizes.map((_, idx) =>
          idx === handle ? targetA : idx === handle + 1 ? pair - targetA : null
        )
      )
    },
    [
      commit,
      direction,
      glide,
      rememberRestoreSize,
      resolveBoundary,
      restore,
      setCollapsedPair,
      sizes,
    ]
  )

  const onHandleKeyDown = React.useCallback(
    (handle: number, event: React.KeyboardEvent<HTMLDivElement>) => {
      const current = dragRef.current
      if (event.key === "Escape" && current) {
        event.preventDefault()
        dragRef.current = null
        setResizing(null)
        setCollapsedPair(handle, current.startMode)
        glide(
          sizes.map((_, idx) =>
            idx === handle
              ? current.a0
              : idx === handle + 1
                ? current.b0
                : null
          )
        )
        return
      }

      const isHorizontal = direction === "horizontal"
      const decKey = isHorizontal ? "ArrowLeft" : "ArrowUp"
      const incKey = isHorizontal ? "ArrowRight" : "ArrowDown"
      const validKeys = [decKey, incKey, "Home", "End", "Enter"]
      if (current || !validKeys.includes(event.key)) return

      event.preventDefault()
      const mode: CollapseMode = collapsed[handle]
        ? "before"
        : collapsed[handle + 1]
          ? "after"
          : "open"
      const canCollapseBefore = specs[handle]!.collapsible
      const canCollapseAfter = specs[handle + 1]!.collapsible

      if (event.key === "Enter") {
        if (mode !== "open") restore(handle, mode)
        else if (canCollapseBefore) collapse(handle, "before")
        else if (canCollapseAfter) collapse(handle, "after")
        return
      }

      const heading =
        goalsRef.current &&
        (sizes[handle]!.isAnimating() || sizes[handle + 1]!.isAnimating())
          ? goalsRef.current
          : null

      stopAnimations()
      const aNow = sizes[handle]!.get()
      const bNow = sizes[handle + 1]!.get()
      const pair = aNow + bNow
      const a = heading ? clamp(heading[handle]!, 0, pair) : aNow
      const step = event.shiftKey ? KEYBOARD_BIG_STEP : KEYBOARD_STEP
      const { lo, hi } = limitsFor(handle, a, pair - a)

      if (event.key === decKey && mode === "after") {
        setCollapsedPair(handle, "open")
        glide(
          sizes.map((_, idx) =>
            idx === handle ? hi : idx === handle + 1 ? pair - hi : null
          )
        )
        return
      }
      if (event.key === incKey && mode === "before") {
        setCollapsedPair(handle, "open")
        glide(
          sizes.map((_, idx) =>
            idx === handle ? lo : idx === handle + 1 ? pair - lo : null
          )
        )
        return
      }
      if (event.key === decKey && a <= lo + 0.5 && canCollapseBefore && mode === "open") {
        collapse(handle, "before")
        return
      }
      if (event.key === incKey && a >= hi - 0.5 && canCollapseAfter && mode === "open") {
        collapse(handle, "after")
        return
      }
      if (mode !== "open") return

      const targetA =
        event.key === "Home"
          ? lo
          : event.key === "End"
            ? hi
            : clamp(a + (event.key === decKey ? -step : step), lo, hi)

      glide(
        sizes.map((_, idx) =>
          idx === handle ? targetA : idx === handle + 1 ? pair - targetA : null
        ),
        event.key === decKey || event.key === incKey
          ? snappySpring
          : smoothSpring
      )
    },
    [
      collapse,
      collapsed,
      direction,
      glide,
      limitsFor,
      restore,
      setCollapsedPair,
      sizes,
      specs,
      stopAnimations,
    ]
  )

  const contextValue = React.useMemo<GroupContextValue>(
    () => ({
      direction,
      specs,
      sizes,
      fades,
      collapsed,
      shares,
      resizing,
      reduced,
      limitsFor,
      onHandlePointerDown,
      onHandlePointerMove,
      onHandlePointerUp,
      onHandleKeyDown,
      onHandleDoubleClick: resetLayout,
    }),
    [
      collapsed,
      direction,
      fades,
      limitsFor,
      onHandleKeyDown,
      onHandlePointerDown,
      onHandlePointerMove,
      onHandlePointerUp,
      reduced,
      resetLayout,
      resizing,
      shares,
      sizes,
      specs,
    ]
  )

  let panelCursor = 0
  let handleCursor = 0

  return (
    <GroupContext.Provider value={contextValue}>
      <div
        ref={groupRef}
        role="group"
        aria-label={label}
        data-slot="resizable-panel-group"
        data-panel-group-direction={direction}
        data-resizing={resizing !== null ? "" : undefined}
        className={cn(
          "flex h-full w-full min-h-0 min-w-0 overflow-hidden",
          direction === "horizontal" ? "flex-row" : "flex-col",
          resizing !== null &&
            (direction === "horizontal"
              ? "cursor-col-resize select-none"
              : "cursor-row-resize select-none"),
          className
        )}
        {...props}
      >
        {flatChildren.map((child, idx) => {
          if (React.isValidElement(child) && child.type === ResizablePanel) {
            const pIdx = panelCursor++
            return (
              <PanelIndexContext.Provider key={child.key ?? `p-${pIdx}`} value={pIdx}>
                {child}
              </PanelIndexContext.Provider>
            )
          }
          if (React.isValidElement(child) && child.type === ResizableHandle) {
            const hIdx = handleCursor++
            return (
              <HandleIndexContext.Provider key={child.key ?? `h-${hIdx}`} value={hIdx}>
                {child}
              </HandleIndexContext.Provider>
            )
          }
          return <React.Fragment key={`other-${idx}`}>{child}</React.Fragment>
        })}
      </div>
    </GroupContext.Provider>
  )
}

export { ResizablePanelGroup, ResizablePanel, ResizableHandle }
