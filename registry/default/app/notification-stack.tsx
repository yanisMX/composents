"use client"

import * as React from "react"
import { ArrowUpRight, BellOff } from "lucide-react"
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const
const STACK_PEEK = 8
const STACK_INSET = 12

export interface NotificationStackItem {
  /** Unique key for the notification. */
  id: string
  /** Heading text on the card. */
  title: React.ReactNode
  /** Optional subtitle below the title. */
  description?: React.ReactNode
  /** Trailing content such as a timestamp. */
  trailing?: React.ReactNode
}

export interface NotificationStackProps {
  /** Notifications to display, newest first. */
  items: NotificationStackItem[]
  /** Controlled expanded state. */
  expanded?: boolean
  /** Initial expanded state when uncontrolled. Default: false */
  defaultExpanded?: boolean
  /** Called when expanded state changes. */
  onExpandedChange?: (expanded: boolean) => void
  /** Called when the expanded stack is clicked. */
  onViewAll?: () => void
  /** Max cards rendered in the stack. Default: 3 */
  maxVisible?: number
  /** Footer text while collapsed. Default: "Notifications" */
  collapsedLabel?: string
  /** Footer text while expanded. Default: "View all" */
  expandedLabel?: string
  /** Empty state label. Default: "All caught up" */
  emptyLabel?: string
  className?: string
}

function NotificationCardContent({ item }: { item: NotificationStackItem }) {
  return (
    <span className="flex min-w-0 flex-col gap-1 py-3.5">
      <span className="flex min-w-0 items-start justify-between gap-3">
        <span className="min-w-0 text-sm font-medium leading-snug text-foreground">
          {item.title}
        </span>
        {item.trailing ? (
          <span className="shrink-0 text-xs text-muted-foreground">
            {item.trailing}
          </span>
        ) : null}
      </span>
      {item.description ? (
        <span className="text-xs leading-relaxed text-muted-foreground">
          {item.description}
        </span>
      ) : null}
    </span>
  )
}

export function NotificationStack({
  items,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  onViewAll,
  maxVisible = 3,
  collapsedLabel = "Notifications",
  expandedLabel = "View all",
  emptyLabel = "All caught up",
  className,
}: NotificationStackProps) {
  const reduce = useReducedMotion() ?? false
  const rootRef = React.useRef<HTMLButtonElement>(null)
  const hasFocus = React.useRef(false)
  const pointerStartedExpanded = React.useRef<boolean | null>(null)
  const [internalExpanded, setInternalExpanded] = React.useState(defaultExpanded)
  const isControlled = expanded !== undefined
  const isExpanded = isControlled ? expanded : internalExpanded

  const setExpanded = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalExpanded(next)
      onExpandedChange?.(next)
    },
    [isControlled, onExpandedChange]
  )

  React.useEffect(() => {
    if (!isExpanded) return
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setExpanded(false)
      }
    }
    document.addEventListener("pointerdown", handleOutside)
    return () => document.removeEventListener("pointerdown", handleOutside)
  }, [isExpanded, setExpanded])

  const visibleItems = items.slice(0, Math.max(1, maxVisible))
  const primaryItem = visibleItems[0]

  const layoutTransition: Transition = reduce ? { duration: 0 } : SPRING_LAYOUT
  const cardTransition: Transition = reduce
    ? { duration: 0 }
    : { duration: 0.32, ease: EASE_OUT }
  const bgTransition: Transition = reduce
    ? { duration: 0 }
    : { duration: 0.26, ease: EASE_OUT }

  if (!primaryItem) {
    return (
      <div
        data-slot="notification-stack"
        className={cn(
          "flex w-full max-w-[22rem] items-center justify-center gap-2 rounded-3xl border border-border bg-muted/60 px-5 py-8 text-sm font-medium text-muted-foreground",
          className
        )}
      >
        <BellOff className="size-4" aria-hidden="true" />
        {emptyLabel}
      </div>
    )
  }

  return (
    <motion.button
      ref={rootRef}
      data-slot="notification-stack"
      type="button"
      initial={false}
      aria-expanded={isExpanded}
      aria-label={
        isExpanded
          ? `Notifications: ${items.length}. ${expandedLabel}.`
          : `Notifications: ${items.length}. Expand notifications.`
      }
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setExpanded(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && !hasFocus.current) {
          setExpanded(false)
        }
      }}
      onPointerDown={() => {
        pointerStartedExpanded.current = isExpanded
      }}
      onFocus={() => {
        hasFocus.current = true
        setExpanded(true)
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return
        hasFocus.current = false
        setExpanded(false)
      }}
      onKeyDown={(event) => {
        pointerStartedExpanded.current = null
        if (event.key === "Escape") {
          event.preventDefault()
          setExpanded(false)
        }
      }}
      onClick={() => {
        const wasExpanded = pointerStartedExpanded.current ?? isExpanded
        pointerStartedExpanded.current = null
        if (!wasExpanded) {
          setExpanded(true)
          return
        }
        if (onViewAll) {
          onViewAll()
          return
        }
        setExpanded(false)
      }}
      className={cn(
        "relative z-10 block w-full max-w-[22rem] cursor-pointer rounded-3xl text-left text-foreground outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
    >
      {/* Reserve intrinsic compact footprint */}
      <span aria-hidden="true" className="invisible block p-3">
        <span className="block rounded-2xl border border-transparent px-4">
          <NotificationCardContent item={primaryItem} />
        </span>
        <span className="mt-2 block h-9" />
      </span>

      <span className="absolute inset-x-0 bottom-0 block p-3">
        <motion.span
          aria-hidden="true"
          layout
          initial={false}
          transition={bgTransition}
          className="absolute inset-0 rounded-3xl border border-border/80 bg-muted/85 shadow-lg backdrop-blur-md"
        />

        <span className={cn("relative z-10 grid gap-1.5", !isExpanded && "pb-2")}>
          {visibleItems.map((item, index) => {
            const isPrimary = index === 0
            return (
              <motion.span
                key={item.id}
                layout="position"
                initial={false}
                animate={{
                  y: isExpanded ? 0 : index * STACK_PEEK,
                  clipPath: isExpanded
                    ? "inset(0px 0px round 16px)"
                    : `inset(0px ${index * STACK_INSET}px round 16px)`,
                }}
                transition={cardTransition}
                className="block rounded-2xl border border-border bg-card px-4 shadow-xs"
                style={{
                  zIndex: visibleItems.length - index,
                  gridColumn: 1,
                  gridRow: isExpanded ? index + 1 : 1,
                }}
              >
                <span
                  className={cn("block", !isPrimary && !isExpanded && "invisible")}
                >
                  <NotificationCardContent item={item} />
                </span>
              </motion.span>
            )
          })}
        </span>

        <motion.span
          layout="position"
          transition={layoutTransition}
          className="relative z-10 mt-2 flex min-h-9 items-center gap-2.5 px-1"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold text-primary-foreground shadow-sm">
            {items.length}
          </span>
          <span className="relative flex h-5 items-center overflow-hidden text-sm font-medium">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={isExpanded ? "expanded" : "collapsed"}
                initial={
                  reduce ? { opacity: 0 } : { y: 12, opacity: 0, filter: "blur(3px)" }
                }
                animate={
                  reduce ? { opacity: 1 } : { y: 0, opacity: 1, filter: "blur(0px)" }
                }
                exit={
                  reduce ? { opacity: 0 } : { y: -12, opacity: 0, filter: "blur(3px)" }
                }
                transition={
                  reduce ? { duration: 0.1 } : { duration: 0.2, ease: EASE_OUT }
                }
                className="inline-flex items-center gap-1"
              >
                {isExpanded ? (
                  <>
                    {expandedLabel}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </>
                ) : (
                  collapsedLabel
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.span>
      </span>
    </motion.button>
  )
}
