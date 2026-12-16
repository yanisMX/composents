// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Transition } from "motion/react"

import { cn } from "@/lib/utils"

export type PopoverSide = "top" | "bottom" | "left" | "right"
export type PopoverAlign = "start" | "center" | "end"

interface PopoverContextValue {
  open: boolean
  setOpen: (next: boolean) => void
  contentId: string
  triggerRef: React.RefObject<HTMLElement | null>
}

const PopoverContext = React.createContext<PopoverContextValue | null>(null)

function usePopoverContext(component: string) {
  const ctx = React.useContext(PopoverContext)
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <Popover>`)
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

interface FloatingCoords {
  top: number
  left: number
  actualSide: PopoverSide
}

function computePopoverPosition(
  trigger: DOMRect,
  content: { width: number; height: number },
  side: PopoverSide,
  align: PopoverAlign,
  sideOffset: number,
  collisionPadding: number
): FloatingCoords {
  const vw = window.innerWidth
  const vh = window.innerHeight

  const space = {
    top: trigger.top - collisionPadding,
    bottom: vh - trigger.bottom - collisionPadding,
    left: trigger.left - collisionPadding,
    right: vw - trigger.right - collisionPadding,
  }

  let actualSide: PopoverSide = side
  if (
    side === "bottom" &&
    space.bottom < content.height + sideOffset &&
    space.top > space.bottom
  ) {
    actualSide = "top"
  } else if (
    side === "top" &&
    space.top < content.height + sideOffset &&
    space.bottom > space.top
  ) {
    actualSide = "bottom"
  } else if (
    side === "right" &&
    space.right < content.width + sideOffset &&
    space.left > space.right
  ) {
    actualSide = "left"
  } else if (
    side === "left" &&
    space.left < content.width + sideOffset &&
    space.right > space.left
  ) {
    actualSide = "right"
  }

  let top = 0
  let left = 0

  if (actualSide === "bottom" || actualSide === "top") {
    top =
      actualSide === "bottom"
        ? trigger.bottom + sideOffset
        : trigger.top - content.height - sideOffset

    if (align === "start") {
      left = trigger.left
    } else if (align === "end") {
      left = trigger.right - content.width
    } else {
      left = trigger.left + (trigger.width - content.width) / 2
    }
  } else {
    left =
      actualSide === "right"
        ? trigger.right + sideOffset
        : trigger.left - content.width - sideOffset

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

function directionalOffset(side: PopoverSide, distance: number) {
  switch (side) {
    case "top":
      return { x: 0, y: distance }
    case "bottom":
      return { x: 0, y: -distance }
    case "left":
      return { x: distance, y: 0 }
    case "right":
      return { x: -distance, y: 0 }
  }
}

const enterSpring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.85,
}

const exitTransition: Transition = {
  duration: 0.14,
  ease: [0.2, 0, 0, 1],
}

const reducedTransition: Transition = {
  duration: 0.1,
}

export interface PopoverProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

function Popover({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: PopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const contentId = React.useId()

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  const value = React.useMemo<PopoverContextValue>(
    () => ({ open, setOpen, contentId, triggerRef }),
    [contentId, open, setOpen]
  )

  return (
    <PopoverContext.Provider value={value}>{children}</PopoverContext.Provider>
  )
}

export interface PopoverTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const PopoverTrigger = React.forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  function PopoverTrigger(
    { asChild = false, type = "button", className, onClick, ...props },
    forwardedRef
  ) {
    const ctx = usePopoverContext("PopoverTrigger")

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event as React.MouseEvent<HTMLButtonElement>)
      if (!event.defaultPrevented) {
        ctx.setOpen(!ctx.open)
      }
    }

    if (asChild) {
      return (
        <Slot
          ref={composeRefs(
            forwardedRef as React.Ref<HTMLElement>,
            ctx.triggerRef
          )}
          data-slot="popover-trigger"
          data-state={ctx.open ? "open" : "closed"}
          aria-haspopup="dialog"
          aria-expanded={ctx.open}
          aria-controls={ctx.open ? ctx.contentId : undefined}
          onClick={handleClick}
          className={className}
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
        data-slot="popover-trigger"
        data-state={ctx.open ? "open" : "closed"}
        aria-haspopup="dialog"
        aria-expanded={ctx.open}
        aria-controls={ctx.open ? ctx.contentId : undefined}
        onClick={handleClick}
        className={cn("active:scale-100", className)}
        {...props}
      />
    )
  }
)

export interface PopoverCloseProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const PopoverClose = React.forwardRef<HTMLButtonElement, PopoverCloseProps>(
  function PopoverClose(
    { asChild = false, type = "button", onClick, ...props },
    forwardedRef
  ) {
    const ctx = usePopoverContext("PopoverClose")

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event as React.MouseEvent<HTMLButtonElement>)
      if (!event.defaultPrevented) {
        ctx.setOpen(false)
        ctx.triggerRef.current?.focus({ preventScroll: true })
      }
    }

    if (asChild) {
      return (
        <Slot
          ref={forwardedRef as React.Ref<HTMLElement>}
          data-slot="popover-close"
          onClick={handleClick}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        />
      )
    }

    return (
      <button
        ref={forwardedRef}
        type={type}
        data-slot="popover-close"
        onClick={handleClick}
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

export interface PopoverContentProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, MotionConflictingProps> {
  side?: PopoverSide
  align?: PopoverAlign
  sideOffset?: number
  collisionPadding?: number
}

const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(
  function PopoverContent(
    {
      className,
      style,
      side = "bottom",
      align = "center",
      sideOffset = 8,
      collisionPadding = 10,
      children,
      ...props
    },
    forwardedRef
  ) {
    const ctx = usePopoverContext("PopoverContent")
    const prefersReducedMotion = useReducedMotion() ?? false
    const contentRef = React.useRef<HTMLDivElement | null>(null)
    const [mounted, setMounted] = React.useState(false)
    const [coords, setCoords] = React.useState<FloatingCoords | null>(null)

    React.useEffect(() => {
      setMounted(true)
    }, [])

    const updatePosition = React.useCallback(() => {
      const trigger = ctx.triggerRef.current
      const content = contentRef.current
      if (!trigger || !content) return
      const triggerRect = trigger.getBoundingClientRect()
      const contentRect = {
        width: content.offsetWidth,
        height: content.offsetHeight,
      }
      setCoords(
        computePopoverPosition(
          triggerRect,
          contentRect,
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
          event.preventDefault()
          ctx.setOpen(false)
          ctx.triggerRef.current?.focus({ preventScroll: true })
        }
      }

      function onPointerDown(event: PointerEvent) {
        const target = event.target
        if (!(target instanceof Node)) return
        if (contentRef.current?.contains(target)) return
        if (ctx.triggerRef.current?.contains(target)) return
        ctx.setOpen(false)
      }

      document.addEventListener("keydown", onKeyDown)
      document.addEventListener("pointerdown", onPointerDown, true)
      return () => {
        document.removeEventListener("keydown", onKeyDown)
        document.removeEventListener("pointerdown", onPointerDown, true)
      }
    }, [ctx])

    if (!mounted || typeof document === "undefined") {
      return null
    }

    const activeSide = coords?.actualSide ?? side
    const enterDelta = directionalOffset(activeSide, 5)
    const exitDelta = directionalOffset(activeSide, 2.5)

    return createPortal(
      <AnimatePresence>
        {ctx.open && (
          <motion.div
            ref={composeRefs(forwardedRef, contentRef)}
            id={ctx.contentId}
            role="dialog"
            tabIndex={-1}
            data-slot="popover-content"
            data-state="open"
            data-side={activeSide}
            data-align={align}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: enterDelta.x, y: enterDelta.y, scale: 0.97 }
            }
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: reducedTransition }
                : {
                    opacity: 0,
                    x: exitDelta.x,
                    y: exitDelta.y,
                    scale: 0.98,
                    transition: exitTransition,
                  }
            }
            transition={
              prefersReducedMotion
                ? reducedTransition
                : {
                    default: enterSpring,
                    opacity: { duration: 0.14, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            style={{
              position: "fixed",
              top: coords ? coords.top : -9999,
              left: coords ? coords.left : -9999,
              visibility: coords ? "visible" : "hidden",
              ...style,
            }}
            className={cn(
              "z-50 min-w-48 max-w-[min(22rem,calc(100vw-1.25rem))] rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg outline-none",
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

export { Popover, PopoverTrigger, PopoverContent, PopoverClose }
