// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
} from "motion/react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

interface BottomSheetContextValue {
  close: () => void
}

const BottomSheetContext = React.createContext<BottomSheetContextValue | null>(
  null
)

export interface BottomSheetProps {
  /** Optional trigger element that opens the sheet. Focus returns to it on close. */
  trigger?: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  title?: string
  description?: string
  /** Resting snap heights as fractions of viewport height (0..1). Defaults to [0.45, 0.92]. */
  detents?: number[]
  /** Initial detent index into sorted detents. Defaults to 0 (smallest). */
  initialDetent?: number
  onDetentChange?: (index: number) => void
  closeLabel?: string
  className?: string
  children: React.ReactNode
}

type Stop = number | "closed"
type DragState = {
  startY: number
  origin: number
  from: number
  moved: boolean
  samples: Array<{ t: number; y: number }>
}

const EXTENSION = 160
const CLOSED_GAP = 40
const PROJECTION = 0.2
const FLICK_VELOCITY = 320
const STRETCH_LIMIT = 120
const LOW_DIM = 0.78

const settleSpring = {
  type: "spring" as const,
  stiffness: 380,
  damping: 36,
  mass: 0.95,
}

const reducedFade = {
  duration: 0.14,
  ease: [0.2, 0, 0, 1] as [number, number, number, number],
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ")

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.getAttribute("aria-hidden") !== "true" &&
      el.offsetParent !== null
  )
}

function rubber(distance: number) {
  return (1 - 1 / ((distance * 0.55) / STRETCH_LIMIT + 1)) * STRETCH_LIMIT
}

function unrubber(stretch: number) {
  return (
    ((1 / (1 - Math.min(stretch, STRETCH_LIMIT - 1) / STRETCH_LIMIT) - 1) *
      STRETCH_LIMIT) /
    0.55
  )
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function velocityOf(samples: DragState["samples"], now: number) {
  const recent = samples.filter((sample) => now - sample.t <= 80)
  const first = recent[0]
  const last = recent[recent.length - 1]
  if (!first || !last || last === first || now - last.t > 60) return 0
  return (last.y - first.y) / ((last.t - first.t) / 1000)
}

export interface BottomSheetCloseProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const BottomSheetClose = React.forwardRef<
  HTMLButtonElement,
  BottomSheetCloseProps
>(function BottomSheetClose(
  { asChild = false, type = "button", onClick, ...props },
  forwardedRef
) {
  const ctx = React.useContext(BottomSheetContext)

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    onClick?.(event as React.MouseEvent<HTMLButtonElement>)
    if (!event.defaultPrevented) {
      ctx?.close()
    }
  }

  if (asChild) {
    return (
      <Slot
        ref={forwardedRef as React.Ref<HTMLElement>}
        data-slot="bottom-sheet-close"
        onClick={handleClick}
        {...(props as React.HTMLAttributes<HTMLElement>)}
      />
    )
  }

  return (
    <button
      ref={forwardedRef}
      type={type}
      data-slot="bottom-sheet-close"
      onClick={handleClick}
      {...props}
    />
  )
})

function BottomSheet({
  trigger,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ...props
}: BottomSheetProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const [mounted, setMounted] = React.useState(false)
  const triggerRef = React.useRef<HTMLElement | null>(null)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  const dismiss = React.useCallback(() => setOpen(false), [setOpen])

  const contextValue = React.useMemo<BottomSheetContextValue>(
    () => ({ close: dismiss }),
    [dismiss]
  )

  return (
    <BottomSheetContext.Provider value={contextValue}>
      {trigger ? (
        <Slot
          ref={(node: HTMLElement | null) => {
            triggerRef.current = node
          }}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          {React.isValidElement(trigger) ? trigger : <button type="button">{trigger}</button>}
        </Slot>
      ) : null}

      {mounted && typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open && (
                <SheetSurface
                  key="bottom-sheet"
                  {...props}
                  triggerRef={triggerRef}
                  onDismiss={dismiss}
                />
              )}
            </AnimatePresence>,
            document.body
          )
        : null}
    </BottomSheetContext.Provider>
  )
}

interface SheetSurfaceProps
  extends Omit<
    BottomSheetProps,
    "trigger" | "open" | "defaultOpen" | "onOpenChange"
  > {
  triggerRef: React.RefObject<HTMLElement | null>
  onDismiss: () => void
}

function SheetSurface({
  title,
  description,
  detents = [0.45, 0.92],
  initialDetent = 0,
  onDetentChange,
  closeLabel = "Close sheet",
  className,
  children,
  triggerRef,
  onDismiss,
}: SheetSurfaceProps) {
  const [isPresent, safeToRemove] = usePresence()
  const reduced = useReducedMotion() ?? false
  const titleId = React.useId()
  const descriptionId = React.useId()

  const detentKey = detents.join(",")
  const stops = React.useMemo(() => {
    const parsed = detentKey
      .split(",")
      .map(Number)
      .filter((stop) => Number.isFinite(stop) && stop > 0 && stop <= 1)
      .sort((a, b) => a - b)
    return parsed.length > 0 ? parsed : [0.45, 0.92]
  }, [detentKey])

  const top = stops.length - 1
  const [detent, setDetent] = React.useState(() =>
    clamp(Math.round(initialDetent), 0, top)
  )
  const [announcement, setAnnouncement] = React.useState("")

  const sheetRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const previousFocusRef = React.useRef<HTMLElement | null>(null)
  const y = useMotionValue(4000)
  const height = useMotionValue(0)
  const presence = useMotionValue(1)
  const detentRef = React.useRef(detent)
  const aim = React.useRef<Stop>(detent)
  const drag = React.useRef<DragState | null>(null)
  const arrive = React.useRef<(() => void) | undefined>(undefined)
  const suppressClick = React.useRef(false)
  const mounted = React.useRef(false)
  const presenceChange = React.useRef({ present: isPresent, at: 0 })

  React.useLayoutEffect(() => {
    presenceChange.current = { present: isPresent, at: performance.now() }
  }, [isPresent])

  // Focus management, Escape key, Tab trap, and body scroll lock
  React.useEffect(() => {
    if (!isPresent) return

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const frame = window.requestAnimationFrame(() => {
      sheetRef.current?.focus({ preventScroll: true })
    })

    function onDocumentKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault()
        onDismiss()
        return
      }
      if (event.key === "Tab") {
        const sheet = sheetRef.current
        if (!sheet) return
        const focusables = getFocusableElements(sheet)
        if (focusables.length === 0) {
          event.preventDefault()
          sheet.focus({ preventScroll: true })
          return
        }
        const first = focusables[0]!
        const last = focusables[focusables.length - 1]!
        const active = document.activeElement
        if (event.shiftKey) {
          if (active === first || !sheet.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else if (active === last || !sheet.contains(active)) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener("keydown", onDocumentKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener("keydown", onDocumentKeyDown)
      document.body.style.overflow = prevOverflow
      const returnTarget = triggerRef.current ?? previousFocusRef.current
      if (returnTarget && document.contains(returnTarget)) {
        returnTarget.focus({ preventScroll: true })
      }
    }
  }, [isPresent, onDismiss, triggerRef])

  const offset = React.useCallback(
    (stop: Stop) => {
      const full = height.get()
      return stop === "closed"
        ? full + CLOSED_GAP
        : full * (1 - stops[stop]! / stops[top]!)
    },
    [height, stops, top]
  )

  const backdrop = useTransform(
    [y, height, presence],
    ([offsetY = 0, full = 0, shown = 0]: number[]) => {
      if (!full) return 0
      const low = full * (1 - stops[0]! / stops[top]!)
      const closed = full + CLOSED_GAP
      const dim =
        offsetY <= low
          ? 1 - (1 - LOW_DIM) * (low ? offsetY / low : 0)
          : LOW_DIM * (1 - (offsetY - low) / (closed - low))
      return clamp(dim, 0, 1) * shown
    }
  )

  const go = React.useCallback(
    (stop: Stop, velocity?: number, onArrive?: () => void) => {
      aim.current = stop
      arrive.current = onArrive
      const target = offset(stop)
      const done = () => {
        const callback = arrive.current
        arrive.current = undefined
        callback?.()
      }
      if (reduced) {
        y.jump(target)
        done()
        return
      }
      animate(y, target, {
        ...settleSpring,
        ...(velocity === undefined ? {} : { velocity }),
        onComplete: done,
      })
    },
    [offset, reduced, y]
  )

  const rest = React.useCallback(
    (stop: number, velocity?: number) => {
      if (stop !== detentRef.current) {
        detentRef.current = stop
        setDetent(stop)
        onDetentChange?.(stop)
        setAnnouncement(
          stop === top
            ? "Sheet expanded"
            : stop === 0
              ? "Sheet collapsed"
              : `Sheet at ${Math.round(stops[stop]! * 100)} percent height`
        )
      }
      const body = bodyRef.current
      if (stop !== top && body && body.scrollTop > 0) {
        body.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
      }
      go(stop, velocity)
    },
    [go, onDetentChange, reduced, stops, top]
  )

  React.useLayoutEffect(() => {
    const sheet = sheetRef.current
    if (!sheet) return
    if (!mounted.current) {
      mounted.current = true
      height.set(sheet.offsetHeight - EXTENSION)
      y.jump(offset("closed"))
      if (reduced) {
        y.jump(offset(detentRef.current))
        presence.jump(0)
      }
    }
    if (isPresent) {
      if (reduced) {
        y.jump(offset(detentRef.current))
        animate(presence, 1, reducedFade)
        return
      }
      presence.jump(1)
      go(detentRef.current)
      return
    }
    if (reduced) {
      animate(presence, 0, { ...reducedFade, onComplete: safeToRemove })
      return
    }
    if (aim.current === "closed" && y.isAnimating()) {
      arrive.current = safeToRemove
    } else {
      go("closed", undefined, safeToRemove)
    }
  }, [go, height, isPresent, offset, presence, reduced, safeToRemove, y])

  React.useEffect(() => {
    const sheet = sheetRef.current
    if (!sheet || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => {
      const next = sheet.offsetHeight - EXTENSION
      if (next === height.get()) return
      height.set(next)
      const stop = aim.current
      if (drag.current || stop === "closed") return
      if (y.isAnimating()) go(stop)
      else y.jump(offset(stop))
    })
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [go, height, offset, y])

  const beginDrag = React.useCallback(
    (clientY: number, time: number) => {
      y.stop()
      const current = y.get()
      drag.current = {
        startY: clientY,
        origin: current < 0 ? -unrubber(-current) : current,
        from: detentRef.current,
        moved: false,
        samples: [{ t: time, y: clientY }],
      }
    },
    [y]
  )

  const moveDrag = React.useCallback(
    (clientY: number, time: number) => {
      const state = drag.current
      if (!state) return
      const delta = clientY - state.startY
      if (!state.moved) {
        if (Math.abs(delta) < 3) return
        state.moved = true
        sheetRef.current?.setAttribute("data-dragging", "")
      }
      const raw = state.origin + delta
      y.set(raw < 0 ? -rubber(-raw) : raw)
      state.samples.push({ t: time, y: clientY })
      if (state.samples.length > 12) state.samples.shift()
    },
    [y]
  )

  const endDrag = React.useCallback(
    (time: number) => {
      const state = drag.current
      drag.current = null
      sheetRef.current?.removeAttribute("data-dragging")
      if (!state) return
      if (!state.moved) {
        const stop = aim.current
        if (stop !== "closed") go(stop)
        return
      }
      suppressClick.current = true
      const current = y.get()
      const velocity = current < 0 ? 0 : velocityOf(state.samples, time)
      const projected = current + velocity * PROJECTION
      const candidates: Stop[] = [...stops.map((_, index) => index), "closed"]
      let target = candidates.reduce((best, stop) =>
        Math.abs(offset(stop) - projected) < Math.abs(offset(best) - projected)
          ? stop
          : best
      )
      if (Math.abs(velocity) > FLICK_VELOCITY && target === state.from) {
        target =
          velocity < 0
            ? Math.min(state.from + 1, top)
            : state.from === 0
              ? "closed"
              : state.from - 1
      }
      if (target === "closed") {
        if (!reduced) go("closed", velocity)
        onDismiss()
        return
      }
      rest(target, velocity)
    },
    [go, offset, onDismiss, reduced, rest, stops, top, y]
  )

  // Touch drag on body moves sheet until fully expanded; once expanded, pulls down from scrollTop === 0
  React.useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    let gesture: {
      x: number
      y: number
      mode: "pending" | "sheet" | "native"
    } | null = null

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      gesture =
        event.touches.length === 1 && touch
          ? { x: touch.clientX, y: touch.clientY, mode: "pending" }
          : null
    }
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!gesture || !touch || event.touches.length !== 1) return
      const dx = touch.clientX - gesture.x
      const dy = touch.clientY - gesture.y
      if (gesture.mode === "pending") {
        const isExpanded = detentRef.current === top
        if (isExpanded) {
          const scrollable = body.scrollHeight > body.clientHeight + 1
          gesture.mode =
            Math.abs(dy) >= Math.abs(dx) &&
            (!scrollable || (body.scrollTop <= 0 && dy > 0))
              ? "sheet"
              : "native"
        } else {
          if (Math.hypot(dx, dy) < 4) return
          gesture.mode = Math.abs(dy) >= Math.abs(dx) ? "sheet" : "native"
        }
        if (gesture.mode === "sheet") beginDrag(touch.clientY, event.timeStamp)
      }
      if (gesture.mode !== "sheet") return
      if (event.cancelable) event.preventDefault()
      moveDrag(touch.clientY, event.timeStamp)
    }
    const onTouchEnd = (event: TouchEvent) => {
      if (gesture?.mode === "sheet") endDrag(event.timeStamp)
      gesture = null
    }

    body.addEventListener("touchstart", onTouchStart, { passive: true })
    body.addEventListener("touchmove", onTouchMove, { passive: false })
    body.addEventListener("touchend", onTouchEnd)
    body.addEventListener("touchcancel", onTouchEnd)
    return () => {
      body.removeEventListener("touchstart", onTouchStart)
      body.removeEventListener("touchmove", onTouchMove)
      body.removeEventListener("touchend", onTouchEnd)
      body.removeEventListener("touchcancel", onTouchEnd)
    }
  }, [beginDrag, endDrag, moveDrag, top])

  React.useEffect(() => {
    const body = bodyRef.current
    const sheet = sheetRef.current
    if (!body || !sheet) return
    const update = () => sheet.toggleAttribute("data-scrolled", body.scrollTop > 1)
    body.addEventListener("scroll", update, { passive: true })
    return () => body.removeEventListener("scroll", update)
  }, [])

  function handleHeaderPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const target = event.target instanceof Element ? event.target : null
    if (event.button !== 0 || !event.isPrimary) return
    if (
      target?.closest("button, a, input, select, textarea, [role='button']") &&
      !target.closest("[data-grabber]")
    ) {
      return
    }
    beginDrag(event.clientY, event.timeStamp)
    const header = event.currentTarget
    const pointerId = event.pointerId
    const isOutside = (next: PointerEvent) =>
      next.pointerId === pointerId &&
      !(next.target instanceof Node && header.contains(next.target))

    const onWindowMove = (next: PointerEvent) => {
      if (!isOutside(next) || !drag.current) return
      moveDrag(next.clientY, next.timeStamp)
      if (drag.current?.moved && !header.hasPointerCapture(pointerId)) {
        try {
          header.setPointerCapture(pointerId)
        } catch {
          // Pointer already ended
        }
      }
    }
    const onWindowUp = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return
      window.removeEventListener("pointermove", onWindowMove)
      window.removeEventListener("pointerup", onWindowUp)
      window.removeEventListener("pointercancel", onWindowUp)
      if (isOutside(next)) endDrag(next.timeStamp)
    }

    window.addEventListener("pointermove", onWindowMove)
    window.addEventListener("pointerup", onWindowUp)
    window.addEventListener("pointercancel", onWindowUp)
  }

  function handleHeaderPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    if (event.pointerType === "mouse" && event.buttons === 0) {
      endDrag(event.timeStamp)
      return
    }
    moveDrag(event.clientY, event.timeStamp)
    if (
      drag.current.moved &&
      !event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }

  function handleHeaderPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    endDrag(event.timeStamp)
  }

  function handleGrabberClick() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    if (stops.length === 1) {
      onDismiss()
      return
    }
    rest(detentRef.current === top ? 0 : top)
  }

  function handleGrabberKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const current = detentRef.current
    const next =
      event.key === "ArrowUp"
        ? Math.min(current + 1, top)
        : event.key === "ArrowDown"
          ? Math.max(current - 1, 0)
          : event.key === "Home"
            ? top
            : event.key === "End"
              ? 0
              : null
    if (next === null) return
    event.preventDefault()
    rest(next)
  }

  function handleBodyWheel(event: React.WheelEvent<HTMLDivElement>) {
    if (detentRef.current !== top && event.deltaY > 4 && !drag.current) {
      rest(top)
    }
  }

  function handleBodyFocus(event: React.FocusEvent<HTMLDivElement>) {
    if (detentRef.current === top || !(event.target instanceof Element)) return
    if (event.target.getBoundingClientRect().bottom > window.innerHeight - 8) {
      rest(top)
    }
  }

  function handleSheetKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const body = bodyRef.current
    if (
      !body ||
      (event.target !== event.currentTarget && event.target !== body)
    ) {
      return
    }
    const down =
      event.key === "ArrowDown" ||
      event.key === "PageDown" ||
      (event.key === " " && !event.shiftKey)
    const up =
      event.key === "ArrowUp" ||
      event.key === "PageUp" ||
      (event.key === " " && event.shiftKey)
    if (!down && !up) return
    event.preventDefault()
    if (down && detentRef.current !== top) {
      rest(top)
      return
    }
    const step = event.key.startsWith("Arrow") ? 48 : body.clientHeight * 0.85
    body.scrollBy({
      top: down ? step : -step,
      behavior: reduced ? "auto" : "smooth",
    })
  }

  const expanded = detent === top
  const maxFraction = stops[top]!

  return (
    <>
      <motion.div
        data-slot="bottom-sheet-overlay"
        data-state={isPresent ? "open" : "closed"}
        aria-hidden="true"
        style={{ opacity: backdrop }}
        onClick={(event) => {
          const { present, at } = presenceChange.current
          if (!present || event.timeStamp < at) return
          onDismiss()
        }}
        className={cn(
          "fixed inset-0 z-50 bg-foreground/30 backdrop-blur-[2px] dark:bg-background/75",
          !isPresent && "pointer-events-none"
        )}
      />

      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        aria-label={title ? undefined : "Bottom sheet"}
        tabIndex={-1}
        data-slot="bottom-sheet"
        data-state={isPresent ? "open" : "closed"}
        data-expanded={expanded ? "" : undefined}
        onKeyDown={handleSheetKeyDown}
        style={{
          y,
          opacity: presence,
          bottom: -EXTENSION,
          height: `calc(${maxFraction * 100}dvh + ${EXTENSION}px)`,
          paddingBottom: `calc(${EXTENSION}px + env(safe-area-inset-bottom, 0px))`,
        }}
        className={cn(
          "group/sheet fixed right-0 left-0 z-50 mx-auto flex w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-b-0 border-border bg-card text-card-foreground shadow-2xl outline-none will-change-transform",
          !isPresent && "pointer-events-none",
          className
        )}
      >
        <div
          data-slot="bottom-sheet-header"
          onPointerDown={handleHeaderPointerDown}
          onPointerMove={handleHeaderPointerMove}
          onPointerUp={handleHeaderPointerUp}
          onPointerCancel={handleHeaderPointerUp}
          className="relative flex-none cursor-grab px-5 pt-2 pb-4 select-none touch-none group-data-[dragging]/sheet:cursor-grabbing after:pointer-events-none after:absolute after:right-0 after:bottom-0 after:left-0 after:h-px after:bg-border after:opacity-0 after:transition-opacity group-data-[scrolled]/sheet:after:opacity-100"
        >
          <button
            type="button"
            data-grabber=""
            aria-label={expanded ? "Collapse sheet" : "Expand sheet"}
            aria-expanded={expanded}
            onClick={handleGrabberClick}
            onKeyDown={handleGrabberKeyDown}
            className="mx-auto mb-1.5 flex h-5 w-14 cursor-inherit items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-9 rounded-full bg-border transition-colors group-data-[dragging]/sheet:bg-muted-foreground hover:bg-muted-foreground"
            />
          </button>

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-base font-semibold leading-snug tracking-tight text-foreground"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id={descriptionId}
                  className="mt-0.5 text-sm leading-relaxed text-muted-foreground"
                >
                  {description}
                </p>
              )}
            </div>

            <button
              type="button"
              aria-label={closeLabel}
              onClick={onDismiss}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer active:scale-[0.96]"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={bodyRef}
          data-slot="bottom-sheet-body"
          onWheel={handleBodyWheel}
          onFocus={handleBodyFocus}
          className={cn(
            "min-h-0 flex-1 overscroll-contain px-5 pt-1 pb-6 text-sm leading-relaxed",
            expanded
              ? "overflow-y-auto touch-pan-y"
              : "overflow-hidden touch-none"
          )}
        >
          {children}
        </div>

        <span className="sr-only" role="status" aria-live="polite">
          {announcement}
        </span>
      </motion.div>
    </>
  )
}

export { BottomSheet, BottomSheetClose }
