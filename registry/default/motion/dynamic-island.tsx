"use client"

import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

interface IslandContextValue {
  view: string | null
}

const IslandContext = React.createContext<IslandContextValue | null>(null)

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SHELL_SPRING = { type: "spring", duration: 0.72, bounce: 0.2 } as const
const CONTENT_SPRING = { type: "spring", duration: 0.72, bounce: 0.32 } as const
const RADIUS = 32
const PILL_WIDTH = 126
const PILL_HEIGHT = 37

function useContentSize() {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const [size, setSize] = React.useState<{ width: number; height: number } | null>(
    null
  )

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setSize({ width: el.offsetWidth, height: el.offsetHeight })
  }, [])

  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      setSize({ width: el.offsetWidth, height: el.offsetHeight })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return [ref, size] as const
}

function IslandSlot({
  keyId,
  children,
  className,
}: {
  keyId: string
  children: React.ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()

  return (
    <motion.div
      key={keyId}
      initial={
        reduce
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.9, y: -8, filter: "blur(5px)" }
      }
      animate={
        reduce
          ? { opacity: 1 }
          : { opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }
      }
      exit={
        reduce
          ? { opacity: 0, transition: { duration: 0.1 } }
          : {
              opacity: 0,
              scale: 0.9,
              y: -6,
              filter: "blur(0px)",
              transition: { duration: 0.08, ease: EASE_OUT },
            }
      }
      transition={reduce ? { duration: 0.15 } : CONTENT_SPRING}
      style={{ transformOrigin: "top center" }}
      className={cn("flex items-center justify-center", className)}
    >
      {children}
    </motion.div>
  )
}

export interface DynamicIslandProps {
  /** Active view id. `null` shows the compact pill. */
  view: string | null
  /** Compact pill content shown when no view is active. */
  compact?: React.ReactNode
  /** DynamicIslandView elements. */
  children?: React.ReactNode
  /** Classes merged onto the island shell. */
  className?: string
}

export function DynamicIsland({
  view,
  compact,
  children,
  className,
}: DynamicIslandProps) {
  const reduce = useReducedMotion()
  const expanded = view !== null
  const [sizerRef, size] = useContentSize()
  const contextValue = React.useMemo(() => ({ view }), [view])

  return (
    <IslandContext.Provider value={contextValue}>
      <motion.div
        data-slot="dynamic-island"
        role="status"
        aria-live="polite"
        initial={false}
        animate={
          size
            ? { width: size.width, height: size.height }
            : { width: PILL_WIDTH, height: PILL_HEIGHT }
        }
        transition={reduce ? { duration: 0 } : SHELL_SPRING}
        style={{ borderRadius: RADIUS }}
        className={cn(
          "relative inline-flex items-start justify-center overflow-hidden bg-foreground text-background shadow-2xl",
          className
        )}
      >
        <div ref={sizerRef} className="w-max">
          <AnimatePresence mode="popLayout" initial={false}>
            {!expanded && compact ? (
              <IslandSlot
                keyId="compact"
                className="min-h-[37px] min-w-[126px] gap-2 px-4 py-1.5 text-xs font-medium"
              >
                {compact}
              </IslandSlot>
            ) : null}
          </AnimatePresence>
          {children}
        </div>
      </motion.div>
    </IslandContext.Provider>
  )
}

export interface DynamicIslandViewProps {
  /** Matches the parent `view` prop when active. */
  id: string
  children: React.ReactNode
  /** Classes merged onto the view's content wrapper. */
  className?: string
}

export function DynamicIslandView({
  id,
  children,
  className,
}: DynamicIslandViewProps) {
  const ctx = React.useContext(IslandContext)
  if (!ctx) {
    throw new Error("DynamicIslandView must be used inside <DynamicIsland>")
  }
  const active = ctx.view === id

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {active ? (
        <IslandSlot keyId={id} className={cn("px-5 py-3.5", className)}>
          {children}
        </IslandSlot>
      ) : null}
    </AnimatePresence>
  )
}
