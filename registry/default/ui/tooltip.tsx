// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Transition } from "motion/react"

import { cn } from "@/lib/utils"

export type TooltipSide = "top" | "bottom" | "left" | "right"
export type TooltipAlign = "start" | "center" | "end"

interface WarmthController {
  isWarm: () => boolean
  markOpened: () => void
  markClosed: () => void
}

function createWarmthController(skipDelayDuration: number): WarmthController {
  let warm = false
  let openCount = 0
  let coolTimer = 0

  return {
    isWarm: () => warm,
    markOpened: () => {
      openCount += 1
      if (typeof window !== "undefined") window.clearTimeout(coolTimer)
      warm = true
    },
    markClosed: () => {
      openCount = Math.max(0, openCount - 1)
      if (openCount > 0 || typeof window === "undefined") return
      window.clearTimeout(coolTimer)
      coolTimer = window.setTimeout(() => {
        warm = false
      }, skipDelayDuration)
    },
  }
}

const defaultWarmth = createWarmthController(300)

interface TooltipProviderContextValue {
  delayDuration: number
  warmth: WarmthController
}

const TooltipProviderContext = React.createContext<TooltipProviderContextValue>(
  {
    delayDuration: 250,
    warmth: defaultWarmth,
  }
)

export interface TooltipProviderProps {
  delayDuration?: number
  skipDelayDuration?: number
  children: React.ReactNode
}

function TooltipProvider({
  delayDuration = 250,
  skipDelayDuration = 300,
  children,
}: TooltipProviderProps) {
  const warmth = React.useMemo(
    () => createWarmthController(skipDelayDuration),
    [skipDelayDuration]
  )

  const value = React.useMemo<TooltipProviderContextValue>(
    () => ({ delayDuration, warmth }),
    [delayDuration, warmth]
  )

  return (
    <TooltipProviderContext.Provider value={value}>
      {children}
    </TooltipProviderContext.Provider>
  )
}

interface TooltipContextValue {
  open: boolean
  instant: boolean
  tooltipId: string
  triggerRef: React.RefObject<HTMLElement | null>
  openWithDelay: () => void
  openImmediately: () => void
  scheduleClose: () => void
  closeImmediately: () => void
  cancelClose: () => void
}

const TooltipContext = React.createContext<TooltipContextValue | null>(null)

function useTooltipContext(component: string) {
  const ctx = React.useContext(TooltipContext)
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <Tooltip>`)
  }
  return ctx
}

function composeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue
      if (typeof ref === "function") {
        ref(node)
      } else {
        ;(ref as React.MutableRefObject<T | null>).current = node
      }
    }
  }
}

interface TooltipCoords {
  top: number
  left: number
  actualSide: TooltipSide
}

function computeTooltipPosition(
  trigger: DOMRect,
  content: { width: number; height: number },
  side: TooltipSide,
  align: TooltipAlign,
  sideOffset: number,
  collisionPadding: number
): TooltipCoords {
  const vw = window.innerWidth
  const vh = window.innerHeight

  const space = {
    top: trigger.top - collisionPadding,
    bottom: vh - trigger.bottom - collisionPadding,
    left: trigger.left - collisionPadding,
    right: vw - trigger.right - collisionPadding,
  }

  let actualSide: TooltipSide = side
  if (
    side === "top" &&
    space.top < content.height + sideOffset &&
    space.bottom > space.top
  ) {
    actualSide = "bottom"
  } else if (
    side === "bottom" &&
    space.bottom < content.height + sideOffset &&
    space.top > space.bottom
  ) {
    actualSide = "top"
  } else if (
    side === "left" &&
    space.left < content.width + sideOffset &&
    space.right > space.left
  ) {
    actualSide = "right"
  } else if (
    side === "right" &&
    space.right < content.width + sideOffset &&
    space.left > space.right
  ) {
    actualSide = "left"
  }

  let top = 0
  let left = 0

  if (actualSide === "top" || actualSide === "bottom") {
    top =
      actualSide === "top"
        ? trigger.top - content.height - sideOffset
        : trigger.bottom + sideOffset

    if (align === "start") {
      left = trigger.left
    } else if (align === "end") {
      left = trigger.right - content.width
    } else {
      left = trigger.left + (trigger.width - content.width) / 2
    }
  } else {
    left =
      actualSide === "left"
        ? trigger.left - content.width - sideOffset
        : trigger.right + sideOffset

    if (align === "start") {
      top = trigger.top
    } else if (align === "end") {
      top = trigger.bottom - content.height
    } else {
      top = trigger.top + (trigger.height - content.height) / 2
    }
  }

  const maxLeft = Math.max(collisionPadding, vw - content.width - collisionPadding)
  const maxTop = Math.max(collisionPadding, vh - content.height - collisionPadding)

  return {
    top: Math.min(Math.max(top, collisionPadding), maxTop),
    left: Math.min(Math.max(left, collisionPadding), maxLeft),
    actualSide,
  }
}

function tooltipTravel(side: TooltipSide) {
  switch (side) {
    case "top":
      return { x: 0, y: 4 }
    case "bottom":
      return { x: 0, y: -4 }
    case "left":
      return { x: 4, y: 0 }
    case "right":
      return { x: -4, y: 0 }
  }
}

export interface TooltipProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  delayDuration?: number
  children: React.ReactNode
}

function Tooltip({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  delayDuration,
  children,
}: TooltipProps) {
  const provider = React.useContext(TooltipProviderContext)
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const [instant, setInstant] = React.useState(false)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const openTimerRef = React.useRef<number>(0)
  const closeTimerRef = React.useRef<number>(0)
  const tooltipId = React.useId()

  const effectiveDelay = delayDuration ?? provider.delayDuration
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  React.useEffect(() => {
    if (!open) return
    provider.warmth.markOpened()
    return () => provider.warmth.markClosed()
  }, [open, provider.warmth])

  React.useEffect(() => {
    return () => {
      window.clearTimeout(openTimerRef.current)
      window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  const cancelClose = React.useCallback(() => {
    window.clearTimeout(closeTimerRef.current)
  }, [])

  const openImmediately = React.useCallback(() => {
    window.clearTimeout(openTimerRef.current)
    window.clearTimeout(closeTimerRef.current)
    setInstant(provider.warmth.isWarm())
    setOpen(true)
  }, [provider.warmth, setOpen])

  const openWithDelay = React.useCallback(() => {
    window.clearTimeout(closeTimerRef.current)
    window.clearTimeout(openTimerRef.current)
    const warm = provider.warmth.isWarm()
    setInstant(warm)
    const wait = warm ? 0 : effectiveDelay
    if (wait <= 0) {
      setOpen(true)
      return
    }
    openTimerRef.current = window.setTimeout(() => {
      setOpen(true)
    }, wait)
  }, [effectiveDelay, provider.warmth, setOpen])

  const scheduleClose = React.useCallback(() => {
    window.clearTimeout(openTimerRef.current)
    window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false)
    }, 80)
  }, [setOpen])

  const closeImmediately = React.useCallback(() => {
    window.clearTimeout(openTimerRef.current)
    window.clearTimeout(closeTimerRef.current)
    setOpen(false)
  }, [setOpen])

  const value = React.useMemo<TooltipContextValue>(
    () => ({
      open,
      instant,
      tooltipId,
      triggerRef,
      openWithDelay,
      openImmediately,
      scheduleClose,
      closeImmediately,
      cancelClose,
    }),
    [
      cancelClose,
      closeImmediately,
      instant,
      open,
      openImmediately,
      openWithDelay,
      scheduleClose,
      tooltipId,
    ]
  )

  return (
    <TooltipContext.Provider value={value}>{children}</TooltipContext.Provider>
  )
}

export interface TooltipTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(
  function TooltipTrigger(
    {
      asChild = false,
      type = "button",
      onPointerEnter,
      onPointerLeave,
      onPointerDown,
      onFocus,
      onBlur,
      ...props
    },
    forwardedRef
  ) {
    const ctx = useTooltipContext("TooltipTrigger")

    const handlePointerEnter = (event: React.PointerEvent<HTMLElement>) => {
      onPointerEnter?.(event as React.PointerEvent<HTMLButtonElement>)
      if (event.pointerType !== "touch") {
        ctx.openWithDelay()
      }
    }

    const handlePointerLeave = (event: React.PointerEvent<HTMLElement>) => {
      onPointerLeave?.(event as React.PointerEvent<HTMLButtonElement>)
      if (event.pointerType !== "touch") {
        ctx.scheduleClose()
      }
    }

    const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
      onPointerDown?.(event as React.PointerEvent<HTMLButtonElement>)
      ctx.closeImmediately()
    }

    const handleFocus = (event: React.FocusEvent<HTMLElement>) => {
      onFocus?.(event as React.FocusEvent<HTMLButtonElement>)
      ctx.openImmediately()
    }

    const handleBlur = (event: React.FocusEvent<HTMLElement>) => {
      onBlur?.(event as React.FocusEvent<HTMLButtonElement>)
      ctx.closeImmediately()
    }

    if (asChild) {
      return (
        <Slot
          ref={composeRefs(
            forwardedRef as React.Ref<HTMLElement>,
            ctx.triggerRef
          )}
          data-slot="tooltip-trigger"
          data-state={ctx.open ? "open" : "closed"}
          aria-describedby={ctx.open ? ctx.tooltipId : undefined}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        />
      )
    }

    return (
      <button
        ref={composeRefs(
          forwardedRef,
          ctx.triggerRef as React.Ref<HTMLButtonElement>
        )}
        type={type}
        data-slot="tooltip-trigger"
        data-state={ctx.open ? "open" : "closed"}
        aria-describedby={ctx.open ? ctx.tooltipId : undefined}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        {...props}
      />
    )
  }
)

type MotionConflictingProps =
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

export interface TooltipContentProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, MotionConflictingProps> {
  side?: TooltipSide
  align?: TooltipAlign
  sideOffset?: number
  collisionPadding?: number
}

const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(
  function TooltipContent(
    {
      className,
      style,
      side = "top",
      align = "center",
      sideOffset = 8,
      collisionPadding = 12,
      children,
      onPointerEnter,
      onPointerLeave,
      ...props
    },
    forwardedRef
  ) {
    const ctx = useTooltipContext("TooltipContent")
    const prefersReducedMotion = useReducedMotion() ?? false
    const contentRef = React.useRef<HTMLDivElement | null>(null)
    const [mounted, setMounted] = React.useState(false)
    const [coords, setCoords] = React.useState<TooltipCoords | null>(null)

    React.useEffect(() => {
      setMounted(true)
    }, [])

    const updatePosition = React.useCallback(() => {
      const trigger = ctx.triggerRef.current
      const content = contentRef.current
      if (!trigger || !content) return
      setCoords(
        computeTooltipPosition(
          trigger.getBoundingClientRect(),
          { width: content.offsetWidth, height: content.offsetHeight },
          side,
          align,
          sideOffset,
          collisionPadding
        )
      )
    }, [align, collisionPadding, ctx.triggerRef, side, sideOffset])

    React.useLayoutEffect(() => {
      if (!ctx.open) return
      updatePosition()

      const content = contentRef.current
      let observer: ResizeObserver | null = null
      if (content && typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(updatePosition)
        observer.observe(content)
      }

      window.addEventListener("resize", updatePosition)
      window.addEventListener("scroll", updatePosition, true)
      return () => {
        observer?.disconnect()
        window.removeEventListener("resize", updatePosition)
        window.removeEventListener("scroll", updatePosition, true)
      }
    }, [ctx.open, updatePosition])

    React.useEffect(() => {
      if (!ctx.open) return
      function onKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          ctx.closeImmediately()
        }
      }
      document.addEventListener("keydown", onKeyDown)
      return () => document.removeEventListener("keydown", onKeyDown)
    }, [ctx])

    if (!mounted || typeof document === "undefined") {
      return null
    }

    const activeSide = coords?.actualSide ?? side
    const travel = tooltipTravel(activeSide)
    const noTravel = prefersReducedMotion || ctx.instant

    const enterTransition: Transition = noTravel
      ? { duration: 0.08, ease: [0.2, 0, 0, 1] }
      : { duration: 0.14, ease: [0.22, 1, 0.36, 1] }

    const exitTransition: Transition = {
      duration: 0.09,
      ease: [0.2, 0, 0, 1],
    }

    return createPortal(
      <AnimatePresence>
        {ctx.open && (
          <motion.div
            ref={composeRefs(forwardedRef, contentRef)}
            id={ctx.tooltipId}
            role="tooltip"
            data-slot="tooltip-content"
            data-state="open"
            data-side={activeSide}
            data-instant={ctx.instant ? "" : undefined}
            initial={
              noTravel
                ? { opacity: 0 }
                : { opacity: 0, x: travel.x, y: travel.y, scale: 0.96 }
            }
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: exitTransition }
                : { opacity: 0, scale: 0.98, transition: exitTransition }
            }
            transition={enterTransition}
            onPointerEnter={(event) => {
              onPointerEnter?.(event)
              ctx.cancelClose()
            }}
            onPointerLeave={(event) => {
              onPointerLeave?.(event)
              ctx.scheduleClose()
            }}
            style={{
              position: "fixed",
              top: coords ? coords.top : -9999,
              left: coords ? coords.left : -9999,
              visibility: coords ? "visible" : "hidden",
              ...style,
            }}
            className={cn(
              "z-50 max-w-60 rounded-lg border border-border/20 bg-foreground px-2.5 py-1.5 text-xs font-medium leading-snug text-background shadow-md select-none",
              className
            )}
            {...props}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    )
  }
)

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent }
