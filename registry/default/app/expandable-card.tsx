// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react"
import type { Transition, Variants } from "motion/react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

type MotionConflictingProps =
  | "title"
  | "children"
  | "onAnimationStart"
  | "onAnimationEnd"
  | "onAnimationIteration"
  | "onDrag"
  | "onDragStart"
  | "onDragEnd"
  | "onDragOver"
  | "onDragLeave"
  | "onDragEnter"
  | "onDragExit"
  | "onDrop"

export interface ExpandableCardProps
  extends Omit<
    React.ComponentPropsWithoutRef<"article">,
    MotionConflictingProps
  > {
  title: React.ReactNode
  description?: string
  /** Optional compact preview or metadata rendered in the header when collapsed (or always). */
  preview?: React.ReactNode
  /** Optional badge rendered beside the title. */
  badge?: React.ReactNode
  children: React.ReactNode
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  /** Optional collapsed width cap in px. Fills container when omitted. */
  width?: number
  /** Optional expanded width cap in px so the card can morph wider when opened. Defaults to `width`. */
  expandedWidth?: number
}

const morphSpring = {
  type: "spring" as const,
  stiffness: 360,
  damping: 36,
  mass: 0.9,
}

const closeHold = 0.06
const settleTimeMs = 450
const instantTransition = { duration: 0 }

function boxTransition(expanded: boolean, hold: boolean) {
  return expanded || !hold ? morphSpring : { ...morphSpring, delay: closeHold }
}

function contentTransition(expanded: boolean): Transition {
  return expanded
    ? { duration: 0.22, ease: [0.2, 0, 0, 1], delay: 0.1 }
    : { duration: 0.1, ease: [0.2, 0, 0, 1] }
}

const wordVariants: Variants = {
  enter: { opacity: 0, y: "0.35em", filter: "blur(3px)" },
  center: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: "-0.3em",
    filter: "blur(3px)",
    transition: { duration: 0.14, ease: [0.2, 0, 0, 1] },
  },
}

function RollingText({ text, reduced }: { text: string; reduced: boolean }) {
  return (
    <span className="relative block">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {text.split(/(\s+)/).map((word, index) => (
            <motion.span
              key={`${index}:${word}`}
              variants={wordVariants}
              initial={reduced ? false : "enter"}
              animate="center"
              exit={reduced ? undefined : "exit"}
              className="inline-block whitespace-pre"
            >
              {word}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </span>
  )
}

function ExpandableCard({
  title,
  description,
  preview,
  badge,
  children,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  width,
  expandedWidth,
  className,
  style,
  onKeyDown,
  ...rest
}: ExpandableCardProps) {
  const [uncontrolledExpanded, setUncontrolledExpanded] =
    React.useState(defaultExpanded)
  const [hold, setHold] = React.useState(true)
  const [room, setRoom] = React.useState<number | null>(null)
  const lastToggleRef = React.useRef(0)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const placedRef = React.useRef(false)
  const panelId = React.useId()
  const triggerId = React.useId()
  const reduceMotion = useReducedMotion() ?? false

  const isControlled = controlledExpanded !== undefined
  const expanded = isControlled ? controlledExpanded : uncontrolledExpanded

  const openCap = expandedWidth ?? width
  const hasWidthMorph = width !== undefined || expandedWidth !== undefined

  React.useLayoutEffect(() => {
    const track = trackRef.current
    if (!track || typeof ResizeObserver === "undefined") return
    const measure = () => setRoom(track.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  const fit = (cap: number | undefined) =>
    room === null ? undefined : Math.min(room, cap ?? room)

  const boxWidth = hasWidthMorph ? fit(expanded ? openCap : width) : undefined
  const innerWidth = hasWidthMorph ? fit(openCap) : undefined

  const boxWidthValue = useMotionValue<number | string>("100%")
  const widthTransition = reduceMotion
    ? instantTransition
    : boxTransition(expanded, hold)

  React.useLayoutEffect(() => {
    if (!hasWidthMorph || boxWidth === undefined) return
    if (!placedRef.current) {
      placedRef.current = true
      boxWidthValue.jump(boxWidth)
      return
    }
    const controls = animate(boxWidthValue, boxWidth, widthTransition)
    return () => controls.stop()
    // Intentionally animate only when target boxWidth changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boxWidth, boxWidthValue, hasWidthMorph])

  const setExpanded = React.useCallback(
    (next: boolean) => {
      const now = performance.now()
      setHold(now - lastToggleRef.current > settleTimeMs)
      lastToggleRef.current = now
      if (!isControlled) setUncontrolledExpanded(next)
      onExpandedChange?.(next)
    },
    [isControlled, onExpandedChange]
  )

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.key !== "Escape" || !expanded) return
    event.preventDefault()
    setExpanded(false)
    triggerRef.current?.focus()
  }

  return (
    <div
      ref={trackRef}
      data-slot="expandable-card-track"
      className="flex w-full min-w-0 justify-center"
    >
      <motion.article
        {...rest}
        data-slot="expandable-card"
        data-expanded={expanded ? "true" : "false"}
        style={{
          ...style,
          ...(hasWidthMorph ? { width: boxWidthValue } : {}),
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
          className
        )}
      >
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          data-slot="expandable-card-trigger"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:bg-muted/80"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <strong className="text-sm font-semibold tracking-tight text-foreground">
                {title}
              </strong>
              {badge}
            </span>
            {description && (
              <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                <RollingText text={description} reduced={reduceMotion} />
              </span>
            )}
            {preview && !expanded && (
              <span className="mt-2.5 block text-xs text-muted-foreground">
                {preview}
              </span>
            )}
          </span>

          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={
              reduceMotion ? instantTransition : boxTransition(expanded, hold)
            }
            className={cn(
              "inline-flex shrink-0 items-center justify-center transition-colors",
              expanded ? "text-foreground" : "text-muted-foreground"
            )}
          >
            <ChevronDown className="size-4" />
          </motion.span>
        </button>

        {/* Kept mounted so rapid re-clicks reverse cleanly from mid-flight; inert prevents tabbing while collapsed */}
        <motion.div
          id={panelId}
          role="region"
          aria-labelledby={triggerId}
          data-slot="expandable-card-panel"
          inert={!expanded}
          initial={false}
          animate={{ height: expanded ? "auto" : 0 }}
          transition={
            reduceMotion ? instantTransition : boxTransition(expanded, hold)
          }
          className="overflow-hidden bg-muted/40 text-sm text-muted-foreground shadow-[inset_0_1px_0_var(--border)]"
        >
          <motion.div
            style={
              innerWidth === undefined ? undefined : { width: innerWidth - 2 }
            }
            initial={false}
            animate={{ opacity: expanded ? 1 : 0 }}
            transition={
              reduceMotion ? instantTransition : contentTransition(expanded)
            }
            className="px-5 pt-4 pb-5"
          >
            {children}
          </motion.div>
        </motion.div>
      </motion.article>
    </div>
  )
}

export { ExpandableCard }
export default ExpandableCard
