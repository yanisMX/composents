import * as React from "react"
import { Check, ChevronDown, Cpu, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

export interface ModelOption {
  id: string
  name: string
  provider: string
  contextWindow?: string
  tag?: string
}

export interface ModelSelectorProps {
  models: ModelOption[]
  value: string
  onValueChange: (id: string) => void
  className?: string
}

export function ModelSelector({
  models,
  value,
  onValueChange,
  className,
}: ModelSelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const rootRef = React.useRef<HTMLDivElement>(null)

  const selected = models.find((m) => m.id === value) ?? models[0]

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return models
    return models.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q) ||
        m.tag?.toLowerCase().includes(q)
    )
  }, [models, query])

  React.useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      data-slot="model-selector"
      className={cn("relative inline-block w-full max-w-xs", className)}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-brand/50 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Cpu className="size-3.5 shrink-0 text-brand" />
          <span className="truncate font-medium text-foreground">
            {selected?.name ?? "Choisir un modèle"}
          </span>
          {selected?.tag && (
            <Badge variant="brand" className="px-1.5 py-0 text-[10px]">
              {selected.tag}
            </Badge>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 z-40 mt-2 w-full overflow-hidden rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
        >
          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filtrer les modèles..."
              className="h-8 w-full rounded-lg border border-input bg-background pr-2.5 pl-8 text-xs outline-none focus-visible:border-ring"
            />
          </div>

          <div className="max-h-60 space-y-0.5 overflow-y-auto">
            {filtered.map((model) => {
              const active = model.id === selected?.id
              return (
                <button
                  key={model.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onValueChange(model.id)
                    setOpen(false)
                    setQuery("")
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                    active
                      ? "bg-brand/15 text-brand"
                      : "hover:bg-muted text-foreground"
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-medium">
                      <span className="truncate">{model.name}</span>
                      {model.tag && (
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground">
                          {model.tag}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {model.provider}
                      {model.contextWindow ? ` • ${model.contextWindow}` : ""}
                    </p>
                  </div>
                  {active && <Check className="size-3.5 shrink-0" />}
                </button>
              )
            })}
            {filtered.length === 0 && (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Aucun modèle correspondant.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
