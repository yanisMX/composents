import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Brain, ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ReasoningPanelProps {
  title?: string
  durationLabel?: string
  isStreaming?: boolean
  defaultOpen?: boolean
  children: React.ReactNode
  className?: string
}

export function ReasoningPanel({
  title = "Raisonnement de l'agent",
  durationLabel,
  isStreaming = false,
  defaultOpen = false,
  children,
  className,
}: ReasoningPanelProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      data-slot="reasoning-panel"
      className={cn(
        "w-full overflow-hidden rounded-xl border border-border bg-card/70",
        className
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-muted/40 cursor-pointer"
      >
        <span className="flex items-center gap-2 font-medium text-muted-foreground">
          <Brain
            className={cn(
              "size-3.5 text-brand",
              isStreaming && !prefersReducedMotion && "animate-pulse"
            )}
          />
          <span className="text-foreground">{title}</span>
          {durationLabel && (
            <span className="font-mono text-[11px] text-muted-foreground">
              • {durationLabel}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { height: 0, opacity: 0 }
            }
            animate={{ height: "auto", opacity: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { height: 0, opacity: 0 }
            }
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-border"
          >
            <div className="space-y-1.5 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
