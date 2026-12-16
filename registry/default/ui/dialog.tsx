// Inspired by / adapted from Arc UI (MIT) — normalized for @composents
"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import type { Transition } from "motion/react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

interface DialogContextValue {
  open: boolean
  setOpen: (next: boolean) => void
  titleId: string
  descriptionId: string
  hasTitle: boolean
  setHasTitle: React.Dispatch<React.SetStateAction<boolean>>
  hasDescription: boolean
  setHasDescription: React.Dispatch<React.SetStateAction<boolean>>
  triggerRef: React.RefObject<HTMLElement | null>
}

const DialogContext = React.createContext<DialogContextValue | null>(null)

function useDialogContext(component: string) {
  const ctx = React.useContext(DialogContext)
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <Dialog>`)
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

const springEnter: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 32,
  mass: 0.9,
}

const fadeExit: Transition = {
  duration: 0.14,
  ease: [0.2, 0, 0, 1],
}

const reducedFade: Transition = {
  duration: 0.1,
}

export interface DialogProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

function Dialog({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}: DialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)
  const [hasTitle, setHasTitle] = React.useState(false)
  const [hasDescription, setHasDescription] = React.useState(false)
  const triggerRef = React.useRef<HTMLElement | null>(null)
  const baseId = React.useId()

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  const value = React.useMemo<DialogContextValue>(
    () => ({
      open,
      setOpen,
      titleId: `${baseId}-title`,
      descriptionId: `${baseId}-description`,
      hasTitle,
      setHasTitle,
      hasDescription,
      setHasDescription,
      triggerRef,
    }),
    [baseId, hasDescription, hasTitle, open, setOpen]
  )

  return (
    <DialogContext.Provider value={value}>{children}</DialogContext.Provider>
  )
}

export interface DialogTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const DialogTrigger = React.forwardRef<HTMLButtonElement, DialogTriggerProps>(
  function DialogTrigger(
    { asChild = false, type = "button", onClick, ...props },
    forwardedRef
  ) {
    const ctx = useDialogContext("DialogTrigger")

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event as React.MouseEvent<HTMLButtonElement>)
      if (!event.defaultPrevented) {
        ctx.setOpen(true)
      }
    }

    if (asChild) {
      return (
        <Slot
          ref={composeRefs(
            forwardedRef as React.Ref<HTMLElement>,
            ctx.triggerRef
          )}
          data-slot="dialog-trigger"
          data-state={ctx.open ? "open" : "closed"}
          aria-haspopup="dialog"
          aria-expanded={ctx.open}
          onClick={handleClick}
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
        data-slot="dialog-trigger"
        data-state={ctx.open ? "open" : "closed"}
        aria-haspopup="dialog"
        aria-expanded={ctx.open}
        onClick={handleClick}
        {...props}
      />
    )
  }
)

export interface DialogCloseProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const DialogClose = React.forwardRef<HTMLButtonElement, DialogCloseProps>(
  function DialogClose(
    { asChild = false, type = "button", onClick, ...props },
    forwardedRef
  ) {
    const ctx = useDialogContext("DialogClose")

    const handleClick = (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event as React.MouseEvent<HTMLButtonElement>)
      if (!event.defaultPrevented) {
        ctx.setOpen(false)
      }
    }

    if (asChild) {
      return (
        <Slot
          ref={forwardedRef as React.Ref<HTMLElement>}
          data-slot="dialog-close"
          onClick={handleClick}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        />
      )
    }

    return (
      <button
        ref={forwardedRef}
        type={type}
        data-slot="dialog-close"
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

export interface DialogContentProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, MotionConflictingProps> {
  showCloseButton?: boolean
  closeLabel?: string
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onInteractOutside?: (event: React.MouseEvent<HTMLDivElement>) => void
}

const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(
  function DialogContent(
    {
      className,
      children,
      showCloseButton = true,
      closeLabel = "Close dialog",
      onEscapeKeyDown,
      onInteractOutside,
      ...props
    },
    forwardedRef
  ) {
    const ctx = useDialogContext("DialogContent")
    const prefersReducedMotion = useReducedMotion() ?? false
    const contentRef = React.useRef<HTMLDivElement | null>(null)
    const previousFocusRef = React.useRef<HTMLElement | null>(null)
    const wasOpenRef = React.useRef(false)
    const [mounted, setMounted] = React.useState(false)

    React.useEffect(() => {
      setMounted(true)
    }, [])

    const { open, setOpen, triggerRef } = ctx

    React.useEffect(() => {
      if (!open) {
        if (wasOpenRef.current) {
          wasOpenRef.current = false
          const returnTarget = triggerRef.current ?? previousFocusRef.current
          if (returnTarget && document.contains(returnTarget)) {
            returnTarget.focus({ preventScroll: true })
          }
          previousFocusRef.current = null
        }
        return
      }

      wasOpenRef.current = true
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null

      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = "hidden"

      const focusFrame = window.requestAnimationFrame(() => {
        const panel = contentRef.current
        if (!panel) return
        if (panel.contains(document.activeElement)) return
        const focusables = getFocusableElements(panel)
        const target = focusables[0] ?? panel
        target.focus({ preventScroll: true })
      })

      function onKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          onEscapeKeyDown?.(event)
          if (!event.defaultPrevented) {
            event.preventDefault()
            setOpen(false)
          }
          return
        }

        if (event.key === "Tab") {
          const panel = contentRef.current
          if (!panel) return
          const focusables = getFocusableElements(panel)
          if (focusables.length === 0) {
            event.preventDefault()
            panel.focus({ preventScroll: true })
            return
          }
          const first = focusables[0]!
          const last = focusables[focusables.length - 1]!
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || !panel.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !panel.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
      }

      document.addEventListener("keydown", onKeyDown)
      return () => {
        window.cancelAnimationFrame(focusFrame)
        document.removeEventListener("keydown", onKeyDown)
        document.body.style.overflow = prevOverflow
      }
    }, [open, setOpen, triggerRef, onEscapeKeyDown])

    if (!mounted || typeof document === "undefined") {
      return null
    }

    return createPortal(
      <AnimatePresence>
        {ctx.open && (
          <div
            data-slot="dialog-portal"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              data-slot="dialog-overlay"
              data-state="open"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{
                opacity: 0,
                transition: prefersReducedMotion ? reducedFade : fadeExit,
              }}
              transition={
                prefersReducedMotion
                  ? reducedFade
                  : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
              }
              onClick={(event) => {
                onInteractOutside?.(event)
                if (!event.defaultPrevented) {
                  ctx.setOpen(false)
                }
              }}
              className="fixed inset-0 bg-foreground/25 backdrop-blur-sm dark:bg-background/75"
            />

            <motion.div
              ref={composeRefs(forwardedRef, contentRef)}
              role="dialog"
              aria-modal="true"
              aria-labelledby={ctx.hasTitle ? ctx.titleId : undefined}
              aria-describedby={
                ctx.hasDescription ? ctx.descriptionId : undefined
              }
              tabIndex={-1}
              data-slot="dialog-content"
              data-state="open"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 8, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: reducedFade }
                  : { opacity: 0, y: 4, scale: 0.98, transition: fadeExit }
              }
              transition={
                prefersReducedMotion
                  ? reducedFade
                  : {
                      default: springEnter,
                      opacity: { duration: 0.14, ease: [0.22, 1, 0.36, 1] },
                    }
              }
              className={cn(
                "relative z-10 grid w-full max-w-lg max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl outline-none",
                className
              )}
              {...props}
            >
              {children}

              {showCloseButton && (
                <button
                  type="button"
                  data-slot="dialog-close"
                  aria-label={closeLabel}
                  onClick={() => ctx.setOpen(false)}
                  className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer active:scale-[0.96]"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )
  }
)

export type DialogHeaderProps = React.ComponentPropsWithoutRef<"div">

function DialogHeader({ className, ...props }: DialogHeaderProps) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-1.5 pr-8 text-center sm:text-left",
        className
      )}
      {...props}
    />
  )
}

export type DialogFooterProps = React.ComponentPropsWithoutRef<"div">

function DialogFooter({ className, ...props }: DialogFooterProps) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

export type DialogTitleProps = React.ComponentPropsWithoutRef<"h2">

const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(
  function DialogTitle({ className, id, ...props }, forwardedRef) {
    const ctx = useDialogContext("DialogTitle")
    const { setHasTitle } = ctx

    React.useEffect(() => {
      setHasTitle(true)
      return () => setHasTitle(false)
    }, [setHasTitle])

    return (
      <h2
        ref={forwardedRef}
        id={id ?? ctx.titleId}
        data-slot="dialog-title"
        className={cn(
          "text-base font-semibold leading-snug tracking-tight text-foreground",
          className
        )}
        {...props}
      />
    )
  }
)

export type DialogDescriptionProps = React.ComponentPropsWithoutRef<"p">

const DialogDescription = React.forwardRef<
  HTMLParagraphElement,
  DialogDescriptionProps
>(function DialogDescription({ className, id, ...props }, forwardedRef) {
  const ctx = useDialogContext("DialogDescription")
  const { setHasDescription } = ctx

  React.useEffect(() => {
    setHasDescription(true)
    return () => setHasDescription(false)
  }, [setHasDescription])

  return (
    <p
      ref={forwardedRef}
      id={id ?? ctx.descriptionId}
      data-slot="dialog-description"
      className={cn("text-sm leading-relaxed text-muted-foreground", className)}
      {...props}
    />
  )
})

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
}
