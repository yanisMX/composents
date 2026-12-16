import * as React from "react"
import {
  CheckCircle2,
  ChevronDown,
  Loader2,
  Wrench,
  XCircle,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

export type ToolCallStatus = "running" | "success" | "error"

export interface ToolCallCardProps {
  toolName: string
  status: ToolCallStatus
  durationMs?: number
  input?: unknown
  output?: unknown
  defaultOpen?: boolean
  className?: string
}

function formatPayload(value: unknown) {
  if (typeof value === "string") return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

export function ToolCallCard({
  toolName,
  status,
  durationMs,
  input,
  output,
  defaultOpen = false,
  className,
}: ToolCallCardProps) {
  const [open, setOpen] = React.useState(defaultOpen)

  return (
    <div
      data-slot="tool-call-card"
      className={cn(
        "w-full overflow-hidden rounded-xl border border-border bg-card text-card-foreground",
        className
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-muted/40 cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Wrench className="size-3.5 shrink-0 text-muted-foreground" />
          <code className="truncate font-mono font-medium text-foreground">
            {toolName}
          </code>
          {status === "running" && (
            <Badge variant="brand" className="gap-1">
              <Loader2 className="size-3 animate-spin" />
              En cours
            </Badge>
          )}
          {status === "success" && (
            <Badge variant="secondary" className="gap-1 text-brand-secondary">
              <CheckCircle2 className="size-3" />
              OK
            </Badge>
          )}
          {status === "error" && (
            <Badge variant="destructive" className="gap-1">
              <XCircle className="size-3" />
              Erreur
            </Badge>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 text-muted-foreground">
          {durationMs !== undefined && (
            <span className="font-mono text-[11px]">{durationMs} ms</span>
          )}
          <ChevronDown
            className={cn(
              "size-3.5 transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </div>
      </button>

      {open && (
        <div className="space-y-3 border-t border-border bg-muted/25 p-3.5 font-mono text-[11px]">
          {input !== undefined && (
            <div>
              <p className="mb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Arguments
              </p>
              <pre className="overflow-x-auto rounded-lg border border-border bg-background p-2.5 text-foreground">
                {formatPayload(input)}
              </pre>
            </div>
          )}
          {output !== undefined && (
            <div>
              <p className="mb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Résultat
              </p>
              <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-background p-2.5 text-foreground">
                {formatPayload(output)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
