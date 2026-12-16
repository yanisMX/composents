import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface DrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
  side?: "bottom" | "right"
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  side = "bottom",
  children,
  footer,
  className,
}: DrawerProps) {
  const prefersReducedMotion = useReducedMotion()

  React.useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onOpenChange(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onOpenChange, open])

  const isRight = side === "right"

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title ?? "Panneau"}
          className="fixed inset-0 z-50 flex"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-background/70 backdrop-blur-sm"
          />

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : isRight
                  ? { x: "100%" }
                  : { y: "100%" }
            }
            animate={isRight ? { x: 0, opacity: 1 } : { y: 0, opacity: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : isRight
                  ? { x: "100%" }
                  : { y: "100%" }
            }
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className={cn(
              "relative z-10 flex flex-col border-border bg-card text-card-foreground shadow-2xl",
              isRight
                ? "ml-auto h-full w-full max-w-md border-l"
                : "mt-auto max-h-[85vh] w-full rounded-t-3xl border-t",
              className
            )}
          >
            {!isRight && (
              <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-muted" />
            )}

            {(title || description) && (
              <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
                <div>
                  {title && (
                    <h2 className="text-base font-semibold tracking-tight">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Fermer"
                  onClick={() => onOpenChange(false)}
                  className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
