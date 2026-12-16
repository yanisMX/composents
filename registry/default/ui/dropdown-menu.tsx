// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Transition } from "motion/react"

import { cn } from "@/lib/utils"

export type DropdownMenuSide = "top" | "bottom" | "left" | "right"
export type DropdownMenuAlign = "start" | "center" | "end"
type InitialFocusTarget = "first" | "last" | "container"

interface DropdownMenuContextValue {
  open: boolean
  setOpen: (next: boolean) => void
  menuId: string
  triggerRef: React.RefObject<HTMLElement | null>
  initialFocusRef: React.RefObject<InitialFocusTarget>
}

const DropdownMenuContext =
  React.createContext<DropdownMenuContextValue | null>(null)

function useDropdownMenuContext(component: string) {
  const ctx = React.useContext(DropdownMenuContext)
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <DropdownMenu>`)
  }
  return ctx
}

interface HighlightContextValue {
  highlightItem: (element: HTMLElement, destructive: boolean) => void
  clearHighlight: () => void
}

const HighlightContext = React.createContext<HighlightContextValue | null>(null)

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

interface MenuCoords {
  top: number
  left: number
  actualSide: DropdownMenuSide
}

function computeMenuPosition(
  trigger: DOMRect,
  content: { width: number; height: number },
  side: DropdownMenuSide,
  align: DropdownMenuAlign,
  sideOffset: number,
  collisionPadding: number
): MenuCoords {
  const vw = window.innerWidth
  const vh = window.innerHeight

  const space = {
    top: trigger.top - collisionPadding,
    bottom: vh - trigger.bottom - collisionPadding,
    left: trigger.left - collisionPadding,
    right: vw - trigger.right - collisionPadding,
  }

  let actualSide: DropdownMenuSide = side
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

function menuOffset(side: DropdownMenuSide, distance: number) {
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

function getEnabledMenuItems(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>('[role="menuitem"]')
  ).filter(
    (item) =>
      !item.hasAttribute("data-disabled") &&
      item.getAttribute("aria-disabled") !== "true"
  )
}

const enterSpring: Transition = {
  type: "spring",
  stiffness: 440,
  damping: 32,
  mass: 0.85,
}

const glideSpring: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 36,
  mass: 0.7,
}

const exitTransition: Transition = {
  duration: 0.11,
  ease: [0.2, 0, 0, 1],
}

export interface DropdownMenuProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

function DropdownMenu({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: DropdownMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const initialFocusRef = React.useRef<InitialFocusTarget>("container")
  const menuId = React.useId()

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  const value = React.useMemo<DropdownMenuContextValue>(
    () => ({ open, setOpen, menuId, triggerRef, initialFocusRef }),
    [menuId, open, setOpen]
  )

  return (
    <DropdownMenuContext.Provider value={value}>
      {children}
    </DropdownMenuContext.Provider>
  )
}

export interface DropdownMenuTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const DropdownMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  DropdownMenuTriggerProps
>(function DropdownMenuTrigger(
  { asChild = false, type = "button", className, onClick, onKeyDown, ...props },
  forwardedRef
) {
  const ctx = useDropdownMenuContext("DropdownMenuTrigger")

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    onClick?.(event as React.MouseEvent<HTMLButtonElement>)
    if (!event.defaultPrevented) {
      ctx.initialFocusRef.current = "container"
      ctx.setOpen(!ctx.open)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event as React.KeyboardEvent<HTMLButtonElement>)
    if (event.defaultPrevented) return
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      if (!ctx.open) {
        event.preventDefault()
        ctx.initialFocusRef.current = "first"
        ctx.setOpen(true)
      }
    } else if (event.key === "ArrowUp") {
      if (!ctx.open) {
        event.preventDefault()
        ctx.initialFocusRef.current = "last"
        ctx.setOpen(true)
      }
    }
  }

  if (asChild) {
    return (
      <Slot
        ref={composeRefs(
          forwardedRef as React.Ref<HTMLElement>,
          ctx.triggerRef
        )}
        data-slot="dropdown-menu-trigger"
        data-state={ctx.open ? "open" : "closed"}
        aria-haspopup="menu"
        aria-expanded={ctx.open}
        aria-controls={ctx.open ? ctx.menuId : undefined}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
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
      data-slot="dropdown-menu-trigger"
      data-state={ctx.open ? "open" : "closed"}
      aria-haspopup="menu"
      aria-expanded={ctx.open}
      aria-controls={ctx.open ? ctx.menuId : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn("active:scale-100", className)}
      {...props}
    />
  )
})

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

export interface DropdownMenuContentProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, MotionConflictingProps> {
  side?: DropdownMenuSide
  align?: DropdownMenuAlign
  sideOffset?: number
  collisionPadding?: number
}

interface HighlightState {
  top: number
  height: number
  destructive: boolean
  glide: boolean
}

const DropdownMenuContent = React.forwardRef<
  HTMLDivElement,
  DropdownMenuContentProps
>(function DropdownMenuContent(
  {
    className,
    style,
    side = "bottom",
    align = "start",
    sideOffset = 6,
    collisionPadding = 12,
    children,
    onKeyDown,
    onPointerLeave,
    ...props
  },
  forwardedRef
) {
  const ctx = useDropdownMenuContext("DropdownMenuContent")
  const prefersReducedMotion = useReducedMotion() ?? false
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const pointerModeRef = React.useRef(false)
  const clearTimerRef = React.useRef<number>(0)
  const [mounted, setMounted] = React.useState(false)
  const [coords, setCoords] = React.useState<MenuCoords | null>(null)
  const [highlight, setHighlight] = React.useState<HighlightState | null>(null)

  React.useEffect(() => {
    setMounted(true)
    return () => window.clearTimeout(clearTimerRef.current)
  }, [])

  const updatePosition = React.useCallback(() => {
    const trigger = ctx.triggerRef.current
    const content = contentRef.current
    if (!trigger || !content) return
    setCoords(
      computeMenuPosition(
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
    if (!ctx.open) {
      setHighlight(null)
      return
    }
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

    const frame = window.requestAnimationFrame(() => {
      const container = contentRef.current
      if (!container) return
      const items = getEnabledMenuItems(container)
      const mode = ctx.initialFocusRef.current
      if (mode === "first" && items[0]) {
        items[0].focus({ preventScroll: true })
      } else if (mode === "last" && items.length > 0) {
        items[items.length - 1]!.focus({ preventScroll: true })
      } else {
        container.focus({ preventScroll: true })
      }
    })

    function onDocumentPointerDown(event: PointerEvent) {
      const target = event.target
      if (!(target instanceof Node)) return
      if (contentRef.current?.contains(target)) return
      if (ctx.triggerRef.current?.contains(target)) return
      ctx.setOpen(false)
    }

    document.addEventListener("pointerdown", onDocumentPointerDown, true)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener("pointerdown", onDocumentPointerDown, true)
    }
  }, [ctx])

  const highlightItem = React.useCallback(
    (element: HTMLElement, destructive: boolean) => {
      window.clearTimeout(clearTimerRef.current)
      const next = {
        top: element.offsetTop,
        height: element.offsetHeight,
        destructive,
      }
      const shouldGlide = pointerModeRef.current
      setHighlight((current) => ({
        ...next,
        glide: shouldGlide && current !== null,
      }))
    },
    []
  )

  const clearHighlight = React.useCallback(() => {
    window.clearTimeout(clearTimerRef.current)
    clearTimerRef.current = window.setTimeout(
      () => setHighlight(null),
      pointerModeRef.current ? 70 : 0
    )
  }, [])

  const highlightCtx = React.useMemo<HighlightContextValue>(
    () => ({ highlightItem, clearHighlight }),
    [clearHighlight, highlightItem]
  )

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented) return

    const container = contentRef.current
    if (!container) return

    if (event.key === "Escape") {
      event.preventDefault()
      ctx.setOpen(false)
      ctx.triggerRef.current?.focus({ preventScroll: true })
      return
    }

    if (event.key === "Tab") {
      ctx.setOpen(false)
      return
    }

    const items = getEnabledMenuItems(container)
    if (items.length === 0) return

    const activeIndex = items.findIndex((el) => el === document.activeElement)

    if (event.key === "ArrowDown") {
      event.preventDefault()
      const nextIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % items.length
      items[nextIndex]!.focus()
      return
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()
      const prevIndex =
        activeIndex < 0
          ? items.length - 1
          : (activeIndex - 1 + items.length) % items.length
      items[prevIndex]!.focus()
      return
    }

    if (event.key === "Home") {
      event.preventDefault()
      items[0]!.focus()
      return
    }

    if (event.key === "End") {
      event.preventDefault()
      items[items.length - 1]!.focus()
      return
    }

    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const char = event.key.toLowerCase()
      const ordered =
        activeIndex >= 0
          ? [...items.slice(activeIndex + 1), ...items.slice(0, activeIndex + 1)]
          : items
      const match = ordered.find((item) =>
        item.textContent?.trim().toLowerCase().startsWith(char)
      )
      if (match) {
        event.preventDefault()
        match.focus()
      }
    }
  }

  if (!mounted || typeof document === "undefined") {
    return null
  }

  const activeSide = coords?.actualSide ?? side
  const enterDelta = menuOffset(activeSide, 5)
  const exitDelta = menuOffset(activeSide, 2.5)

  return createPortal(
    <AnimatePresence>
      {ctx.open && (
        <HighlightContext.Provider value={highlightCtx}>
          <motion.div
            ref={composeRefs(forwardedRef, contentRef)}
            id={ctx.menuId}
            role="menu"
            aria-orientation="vertical"
            tabIndex={-1}
            data-slot="dropdown-menu-content"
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
                ? { opacity: 0, transition: exitTransition }
                : {
                    opacity: 0,
                    x: exitDelta.x,
                    y: exitDelta.y,
                    scale: 0.985,
                    transition: exitTransition,
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.08 }
                : {
                    default: enterSpring,
                    opacity: { duration: 0.12, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            onPointerMoveCapture={() => {
              pointerModeRef.current = true
            }}
            onKeyDownCapture={() => {
              pointerModeRef.current = false
            }}
            onKeyDown={handleMenuKeyDown}
            onPointerLeave={(event) => {
              onPointerLeave?.(event)
              clearHighlight()
            }}
            style={{
              position: "fixed",
              top: coords ? coords.top : -9999,
              left: coords ? coords.left : -9999,
              visibility: coords ? "visible" : "hidden",
              ...style,
            }}
            className={cn(
              "relative z-50 min-w-48 overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg outline-none",
              className
            )}
            {...props}
          >
            {/* Gliding active-item highlight pill (Arc UI signature interaction) */}
            <motion.span
              aria-hidden="true"
              data-slot="dropdown-menu-highlight"
              initial={false}
              animate={
                highlight
                  ? {
                      y: highlight.top,
                      height: highlight.height,
                      opacity: 1,
                    }
                  : { opacity: 0 }
              }
              transition={{
                default:
                  highlight?.glide && !prefersReducedMotion
                    ? glideSpring
                    : { duration: 0 },
                opacity: { duration: prefersReducedMotion ? 0 : 0.1 },
              }}
              className={cn(
                "pointer-events-none absolute top-0 right-1.5 left-1.5 rounded-lg transition-colors duration-100",
                highlight?.destructive ? "bg-destructive/12" : "bg-accent"
              )}
            />
            {children}
          </motion.div>
        </HighlightContext.Provider>
      )}
    </AnimatePresence>,
    document.body
  )
})

export interface DropdownMenuItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  inset?: boolean
  variant?: "default" | "destructive"
  onSelect?: () => void
}

const DropdownMenuItem = React.forwardRef<
  HTMLButtonElement,
  DropdownMenuItemProps
>(function DropdownMenuItem(
  {
    className,
    inset = false,
    variant = "default",
    disabled = false,
    onSelect,
    onClick,
    onKeyDown,
    onPointerMove,
    onFocus,
    ...props
  },
  forwardedRef
) {
  const ctx = useDropdownMenuContext("DropdownMenuItem")
  const highlightCtx = React.useContext(HighlightContext)
  const isDestructive = variant === "destructive"

  function activate() {
    if (disabled) return
    onSelect?.()
    ctx.setOpen(false)
    ctx.triggerRef.current?.focus({ preventScroll: true })
  }

  return (
    <button
      ref={forwardedRef}
      type="button"
      role="menuitem"
      tabIndex={disabled ? undefined : -1}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      data-inset={inset ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      onPointerMove={(event) => {
        onPointerMove?.(event)
        if (disabled) return
        if (document.activeElement !== event.currentTarget) {
          event.currentTarget.focus({ preventScroll: true })
        } else {
          highlightCtx?.highlightItem(event.currentTarget, isDestructive)
        }
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (disabled) return
        highlightCtx?.highlightItem(event.currentTarget, isDestructive)
      }}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) {
          activate()
        }
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || disabled) return
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          activate()
        }
      }}
      className={cn(
        "relative z-10 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors outline-none select-none cursor-pointer disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        isDestructive
          ? "text-destructive [&_svg]:text-destructive"
          : "text-popover-foreground [&_svg]:text-muted-foreground",
        inset && "pl-8",
        className
      )}
      {...props}
    />
  )
})

export type DropdownMenuSeparatorProps = React.ComponentPropsWithoutRef<"div">

function DropdownMenuSeparator({
  className,
  ...props
}: DropdownMenuSeparatorProps) {
  return (
    <div
      role="separator"
      data-slot="dropdown-menu-separator"
      className={cn("relative z-10 -mx-1.5 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

export interface DropdownMenuLabelProps
  extends React.ComponentPropsWithoutRef<"div"> {
  inset?: boolean
}

function DropdownMenuLabel({
  className,
  inset = false,
  ...props
}: DropdownMenuLabelProps) {
  return (
    <div
      data-slot="dropdown-menu-label"
      data-inset={inset ? "" : undefined}
      className={cn(
        "relative z-10 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground",
        inset && "pl-8",
        className
      )}
      {...props}
    />
  )
}

export type DropdownMenuShortcutProps = React.ComponentPropsWithoutRef<"span">

function DropdownMenuShortcut({
  className,
  ...props
}: DropdownMenuShortcutProps) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto font-mono text-[11px] tracking-wider text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuShortcut,
}
