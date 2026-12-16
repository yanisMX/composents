"use client"

import * as React from "react"
import { ChevronRight, Ellipsis } from "lucide-react"
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
  type HTMLMotionProps,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const
const MORPH_ENTER = { type: "spring", duration: 0.26, bounce: 0 } as const
const MORPH_EXIT = { duration: 0.2, ease: EASE_OUT } as const

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled):not([type='hidden'])",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "[tabindex]:not([tabindex='-1'])",
].join(",")

type Side = "top" | "bottom"
type Align = "start" | "end"

function clipAt(side: Side, align: Align, radius: number, inset: number) {
  return `inset(${side === "top" ? inset : 0}% ${align === "start" ? inset : 0}% ${side === "bottom" ? inset : 0}% ${align === "end" ? inset : 0}% round ${radius}px)`
}

function useHoverCapable() {
  const [canHover, setCanHover] = React.useState(false)

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () => setCanHover(mq.matches)
    update()
    mq.addEventListener?.("change", update)
    return () => mq.removeEventListener?.("change", update)
  }, [])

  return canHover
}

export const breadcrumbMessages = {
  label: "Breadcrumb",
  showHidden: "Show hidden paths",
}

export type BreadcrumbMessages = typeof breadcrumbMessages

const BreadcrumbLabels = React.createContext<
  Partial<BreadcrumbMessages> | undefined
>(undefined)

function useBreadcrumbMessages() {
  const overrides = React.useContext(BreadcrumbLabels)
  return React.useMemo(
    () => ({ ...breadcrumbMessages, ...overrides }),
    [overrides]
  )
}

export type BreadcrumbProps = React.ComponentPropsWithRef<"nav"> & {
  /** Override any built-in accessible label. */
  labels?: Partial<BreadcrumbMessages>
}

/** A navigation landmark. Keep it mounted while the route changes. */
export function Breadcrumb({
  className,
  children,
  labels,
  ...props
}: BreadcrumbProps) {
  const id = React.useId()
  const messages = { ...breadcrumbMessages, ...labels }

  return (
    <nav
      data-slot="breadcrumb"
      aria-label={messages.label}
      {...props}
      className={cn("min-w-0", className)}
    >
      <BreadcrumbLabels.Provider value={labels}>
        <LayoutGroup id={id}>{children}</LayoutGroup>
      </BreadcrumbLabels.Provider>
    </nav>
  )
}

export type BreadcrumbListProps = React.ComponentPropsWithRef<"ol"> & {
  /** Maximum visible slots, including the ellipsis. Minimum 3; Infinity disables collapsing. Default: 4 */
  maxItems?: number
  /** Accessible label for the hidden ancestor disclosure. */
  overflowLabel?: string
}

/** Pass keyed BreadcrumbItems directly so entering and leaving routes animate. */
export function BreadcrumbList({
  className,
  children,
  maxItems = 4,
  overflowLabel,
  ...props
}: BreadcrumbListProps) {
  const items = React.Children.toArray(children)
  const limit = Number.isFinite(maxItems) ? Math.max(3, Math.floor(maxItems)) : 4
  const collapse = maxItems !== Infinity && items.length > limit
  const tailCount = limit - 2
  const visible = collapse
    ? [
        items[0],
        <BreadcrumbItem key="breadcrumb-overflow">
          <BreadcrumbSeparator />
          <BreadcrumbEllipsis label={overflowLabel}>
            {items.slice(1, -tailCount)}
          </BreadcrumbEllipsis>
        </BreadcrumbItem>,
        ...items.slice(-tailCount),
      ]
    : items

  return (
    <ol
      {...props}
      className={cn(
        "relative flex flex-wrap items-center gap-x-1 gap-y-1 text-sm",
        className
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {visible}
      </AnimatePresence>
    </ol>
  )
}

export type BreadcrumbItemProps = HTMLMotionProps<"li">

/** Use a stable route key; put its optional separator inside this item. */
export const BreadcrumbItem = React.forwardRef<HTMLLIElement, BreadcrumbItemProps>(
  function BreadcrumbItem({ className, style, children, ...props }, ref) {
    const reduce = useReducedMotion() ?? false
    const present = useIsPresent()
    const itemRef = React.useRef<HTMLLIElement>(null)

    React.useLayoutEffect(() => {
      const item = itemRef.current
      if (!item || !present) return
      const measure = () => {
        item.style.setProperty(
          "--breadcrumb-exit-width",
          `${item.getBoundingClientRect().width}px`
        )
      }
      measure()
      const observer = new ResizeObserver(measure)
      observer.observe(item)
      return () => observer.disconnect()
    }, [present])

    const hidden = { opacity: 0, y: reduce ? 0 : 6 }

    return (
      <motion.li
        ref={(node) => {
          itemRef.current = node
          if (typeof ref === "function") ref(node)
          else if (ref) ref.current = node
        }}
        layout={reduce ? false : "position"}
        initial={hidden}
        animate={{ opacity: 1, y: 0 }}
        exit={hidden}
        transition={{ duration: 0.2, ease: EASE_OUT, layout: SPRING_LAYOUT }}
        {...props}
        inert={!present}
        aria-hidden={!present || undefined}
        style={{
          ...style,
          minWidth: present ? style?.minWidth : "var(--breadcrumb-exit-width)",
          pointerEvents: present ? style?.pointerEvents : "none",
        }}
        className={cn(
          "relative inline-flex min-w-0 max-w-full items-center gap-1",
          className
        )}
      >
        {children}
      </motion.li>
    )
  }
)

export type BreadcrumbLinkProps = React.ComponentPropsWithRef<"a"> & {
  /** Render a custom router link, spreading the provided anchor props onto it. */
  render?: (props: React.ComponentPropsWithRef<"a">) => React.ReactElement
}

export function BreadcrumbLink({
  className,
  render,
  ...props
}: BreadcrumbLinkProps) {
  const linkProps = {
    ...props,
    className: cn(
      "inline-flex min-h-8 min-w-0 items-center gap-1.5 rounded-full px-3 font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&>svg]:size-3.5 [&>svg]:shrink-0",
      className
    ),
  }
  return render ? render(linkProps) : <a {...linkProps} />
}

export type BreadcrumbPageProps = React.ComponentPropsWithRef<"span">

export function BreadcrumbPage({
  className,
  children,
  ...props
}: BreadcrumbPageProps) {
  return (
    <span
      {...props}
      aria-current="page"
      className={cn(
        "relative isolate inline-flex min-h-8 min-w-0 items-center gap-1.5 rounded-full px-3 font-medium text-foreground [overflow-wrap:anywhere] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-3.5 [&>svg]:shrink-0",
        className
      )}
    >
      {children}
    </span>
  )
}

export type BreadcrumbSeparatorProps = React.ComponentPropsWithRef<"span">

/** Decorative separator, placed inside the following BreadcrumbItem. */
export function BreadcrumbSeparator({
  className,
  children,
  ...props
}: BreadcrumbSeparatorProps) {
  return (
    <span
      {...props}
      aria-hidden="true"
      data-breadcrumb-separator=""
      className={cn(
        "inline-flex shrink-0 items-center text-muted-foreground/50 [&>svg]:size-3.5 rtl:rotate-180",
        className
      )}
    >
      {children ?? <ChevronRight />}
    </span>
  )
}

export interface BreadcrumbEllipsisProps {
  /** Hidden BreadcrumbItems, in path order. */
  children: React.ReactNode
  /** Classes merged onto the wrapper around the ellipsis button. */
  className?: string
  /** Accessible name for the ellipsis button. Default: "Show hidden paths" */
  label?: string
}

/** Hover disclosure with click/touch toggle and keyboard access to ancestor links. */
export function BreadcrumbEllipsis({
  children,
  className,
  label,
}: BreadcrumbEllipsisProps) {
  const messages = useBreadcrumbMessages()
  const baseId = React.useId()
  const triggerId = `${baseId}-trigger`
  const contentId = `${baseId}-content`
  const [open, setOpen] = React.useState(false)
  const [placement, setPlacement] = React.useState<{
    align: Align
    side: Side
    width: number
  }>({ align: "start", side: "bottom", width: 224 })
  const canHover = useHoverCapable()
  const present = useIsPresent()
  const rootRef = React.useRef<HTMLSpanElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const panelRef = React.useRef<HTMLOListElement>(null)
  const focusOnOpen = React.useRef(false)
  const keyboardTriggerRef = React.useRef(false)
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const isVisible = open && present

  React.useLayoutEffect(() => {
    if (!isVisible) return
    const update = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const right = window.innerWidth - rect.left - 8
      const left = rect.right - 8
      const align: Align = right < 224 && left > right ? "end" : "start"
      const below = window.innerHeight - rect.bottom
      setPlacement({
        align,
        side: below < 280 && rect.top > below ? "top" : "bottom",
        width: Math.max(32, Math.min(224, align === "start" ? right : left)),
      })
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [isVisible])

  const cancelClose = React.useCallback(() => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current)
    closeTimer.current = null
  }, [])

  const leave = React.useCallback(() => {
    cancelClose()
    closeTimer.current = setTimeout(() => {
      if (
        !panelRef.current?.contains(document.activeElement) &&
        document.activeElement !== triggerRef.current
      ) {
        setOpen(false)
      }
    }, 160)
  }, [cancelClose])

  React.useEffect(
    () => () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current)
    },
    []
  )

  React.useEffect(() => {
    if (!isVisible) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      setOpen(false)
      if (
        document.activeElement instanceof HTMLElement &&
        panelRef.current?.contains(document.activeElement)
      ) {
        triggerRef.current?.focus()
      }
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (target instanceof Node && !rootRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (
        target instanceof Node &&
        target !== triggerRef.current &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("pointerdown", onPointerDown, true)
    document.addEventListener("focusin", onFocusIn)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("pointerdown", onPointerDown, true)
      document.removeEventListener("focusin", onFocusIn)
    }
  }, [isVisible])

  return (
    <span
      ref={rootRef}
      className={cn("relative inline-flex", className)}
      onPointerEnter={(event) => {
        cancelClose()
        if (canHover && event.pointerType === "mouse") {
          focusOnOpen.current = false
          setOpen(true)
        }
      }}
      onPointerLeave={leave}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-label={label ?? messages.showHidden}
        aria-haspopup="dialog"
        aria-expanded={isVisible}
        aria-controls={isVisible ? contentId : undefined}
        className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onPointerDown={() => {
          keyboardTriggerRef.current = false
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            keyboardTriggerRef.current = true
          } else if (event.key === "ArrowDown") {
            event.preventDefault()
            focusOnOpen.current = true
            setOpen(true)
            panelRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus()
          }
        }}
        onClick={(event) => {
          const isKeyboard = keyboardTriggerRef.current && event.detail === 0
          keyboardTriggerRef.current = false
          focusOnOpen.current = !open && isKeyboard
          setOpen((prev) => !prev)
        }}
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </button>

      <AnimatePresence>
        {isVisible ? (
          <BreadcrumbOverflowPopover
            contentId={contentId}
            triggerId={triggerId}
            side={placement.side}
            align={placement.align}
            width={placement.width}
            panelRef={panelRef}
            focusOnOpen={focusOnOpen}
            onPointerEnter={() => {
              cancelClose()
              setOpen(true)
            }}
            onPointerLeave={leave}
            onNavigate={() => setOpen(false)}
          >
            {children}
          </BreadcrumbOverflowPopover>
        ) : null}
      </AnimatePresence>
    </span>
  )
}

function BreadcrumbOverflowPopover({
  contentId,
  triggerId,
  side,
  align,
  width,
  panelRef,
  focusOnOpen,
  onPointerEnter,
  onPointerLeave,
  onNavigate,
  children,
}: {
  contentId: string
  triggerId: string
  side: Side
  align: Align
  width: number
  panelRef: React.RefObject<HTMLOListElement | null>
  focusOnOpen: React.RefObject<boolean>
  onPointerEnter: () => void
  onPointerLeave: () => void
  onNavigate: () => void
  children: React.ReactNode
}) {
  const reduce = useReducedMotion() ?? false
  const [isPresent, safeToRemove] = usePresence()
  const radius = 16
  const progress = useMotionValue(0)
  const clipPath = useTransform(progress, (p) =>
    clipAt(side, align, radius, 92 * (1 - p))
  )
  const surfaceOpacity = useTransform(progress, [0, 0.15], [0, 1])
  const fade = useMotionValue(reduce ? 0 : 1)

  const safeToRemoveRef = React.useRef(safeToRemove)
  React.useLayoutEffect(() => {
    safeToRemoveRef.current = safeToRemove
  })

  React.useEffect(() => {
    const settle = () => {
      if (!isPresent) safeToRemoveRef.current?.()
    }
    if (reduce) {
      progress.jump(1)
      const controls = animate(fade, isPresent ? 1 : 0, {
        duration: 0.12,
        onComplete: settle,
      })
      return () => controls.stop()
    }
    const controls = animate(progress, isPresent ? 1 : 0, {
      ...(isPresent ? MORPH_ENTER : MORPH_EXIT),
      onComplete: settle,
    })
    return () => controls.stop()
  }, [fade, progress, isPresent, reduce])

  React.useLayoutEffect(() => {
    if (!focusOnOpen.current || !isPresent) return
    const focusFirst = () =>
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus()
    focusFirst()
    const frame = requestAnimationFrame(() => {
      focusFirst()
      ;(focusOnOpen as React.MutableRefObject<boolean>).current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [focusOnOpen, isPresent, panelRef])

  return (
    <motion.div
      inert={!isPresent}
      style={{
        opacity: reduce ? fade : surfaceOpacity,
        pointerEvents: isPresent ? "auto" : "none",
      }}
      className={cn(
        "absolute z-50",
        side === "bottom" ? "top-full mt-1.5" : "bottom-full mb-1.5",
        align === "start" ? "left-0" : "right-0"
      )}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <motion.div
        id={contentId}
        role="dialog"
        aria-labelledby={triggerId}
        tabIndex={-1}
        style={{
          clipPath: reduce ? undefined : clipPath,
          borderRadius: radius,
        }}
        className="overflow-hidden border border-border bg-popover p-2 text-popover-foreground shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <ol
          ref={panelRef}
          style={{ width: Math.max(120, width - 18) }}
          onClick={(event) => {
            if ((event.target as Element).closest("a[href]")) onNavigate()
          }}
          className="flex max-h-64 flex-col gap-0.5 overflow-y-auto [&>li]:w-full [&_a]:w-full [&_a]:py-1 [&_a]:[overflow-wrap:anywhere] [&_[data-breadcrumb-separator]]:hidden"
        >
          {children}
        </ol>
      </motion.div>
    </motion.div>
  )
}
