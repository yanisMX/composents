import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { CornerDownLeft, Search } from "lucide-react"

import { cn } from "@/lib/utils"

export interface CommandItem {
  id: string
  label: string
  group?: string
  shortcut?: string
  icon?: React.ReactNode
  keywords?: string[]
  onSelect: () => void
}

export interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: CommandItem[]
  placeholder?: string
  emptyLabel?: string
  enableGlobalShortcut?: boolean
  className?: string
}

export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder = "Taper une commande ou rechercher...",
  emptyLabel = "Aucun résultat.",
  enableGlobalShortcut = true,
  className,
}: CommandPaletteProps) {
  const prefersReducedMotion = useReducedMotion()
  const [query, setQuery] = React.useState("")
  const [activeIndex, setActiveIndex] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group?.toLowerCase().includes(q) ||
        item.keywords?.some((k) => k.toLowerCase().includes(q))
    )
  }, [items, query])

  React.useEffect(() => {
    setActiveIndex(0)
  }, [query, open])

  React.useEffect(() => {
    if (open) {
      setQuery("")
      window.setTimeout(() => inputRef.current?.focus(), 10)
    }
  }, [open])

  React.useEffect(() => {
    if (!enableGlobalShortcut) return
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        onOpenChange(!open)
      } else if (e.key === "Escape" && open) {
        e.preventDefault()
        onOpenChange(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [enableGlobalShortcut, onOpenChange, open])

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((i) =>
        filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
      )
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault()
      filtered[activeIndex].onSelect()
      onOpenChange(false)
    }
  }

  const grouped = React.useMemo(() => {
    const map = new Map<string, CommandItem[]>()
    for (const item of filtered) {
      const key = item.group ?? "Actions"
      map.set(key, [...(map.get(key) ?? []), item])
    }
    return Array.from(map.entries())
  }, [filtered])

  let runningIndex = -1

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Palette de commandes"
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[14vh]"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.15 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-background/70 backdrop-blur-sm"
          />

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: -8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: -6 }
            }
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl",
              className
            )}
          >
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {grouped.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  {emptyLabel}
                </p>
              ) : (
                grouped.map(([group, groupItems]) => (
                  <div key={group} className="mb-2 last:mb-0">
                    <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {group}
                    </p>
                    {groupItems.map((item) => {
                      runningIndex += 1
                      const idx = runningIndex
                      const active = idx === activeIndex
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            item.onSelect()
                            onOpenChange(false)
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                            active
                              ? "bg-brand/15 text-brand"
                              : "text-foreground hover:bg-muted/70"
                          )}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            {item.icon && (
                              <span className="inline-flex shrink-0 [&_svg]:size-4">
                                {item.icon}
                              </span>
                            )}
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.shortcut ? (
                            <kbd className="rounded border border-border bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                              {item.shortcut}
                            </kbd>
                          ) : active ? (
                            <CornerDownLeft className="size-3.5 shrink-0 opacity-70" />
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
