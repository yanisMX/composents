import * as React from "react"
import { ArrowUp, Paperclip, Square, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export interface PromptAttachment {
  id: string
  name: string
}

export interface PromptInputProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  onStop?: () => void
  onAttachClick?: () => void
  attachments?: PromptAttachment[]
  onRemoveAttachment?: (id: string) => void
  isStreaming?: boolean
  placeholder?: string
  toolbarLeft?: React.ReactNode
  className?: string
}

export function PromptInput({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onStop,
  onAttachClick,
  attachments = [],
  onRemoveAttachment,
  isStreaming = false,
  placeholder = "Demande quelque chose à ton agent...",
  toolbarLeft,
  className,
}: PromptInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : uncontrolled

  function setValue(next: string) {
    if (!isControlled) setUncontrolled(next)
    onValueChange?.(next)
  }

  React.useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [value])

  function submit() {
    const trimmed = value.trim()
    if (!trimmed || isStreaming) return
    onSubmit?.(trimmed)
    setValue("")
  }

  return (
    <div
      data-slot="prompt-input"
      className={cn(
        "w-full rounded-2xl border border-border bg-card p-3 shadow-sm transition-colors focus-within:border-brand/60 focus-within:ring-[3px] focus-within:ring-brand/15",
        className
      )}
    >
      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {attachments.map((att) => (
            <span
              key={att.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs text-foreground"
            >
              <Paperclip className="size-3 text-muted-foreground" />
              <span className="max-w-40 truncate">{att.name}</span>
              {onRemoveAttachment && (
                <button
                  type="button"
                  aria-label={`Retirer ${att.name}`}
                  onClick={() => onRemoveAttachment(att.id)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
        }}
        placeholder={placeholder}
        className="max-h-48 w-full resize-none bg-transparent px-1 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground"
      />

      <div className="mt-2 flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          {onAttachClick && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Joindre un fichier"
              onClick={onAttachClick}
              className="size-8"
            >
              <Paperclip className="size-4" />
            </Button>
          )}
          {toolbarLeft}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-[11px] text-muted-foreground sm:inline">
            Entrée pour envoyer
          </span>
          {isStreaming ? (
            <Button
              type="button"
              size="icon"
              variant="destructive"
              aria-label="Arrêter la génération"
              onClick={onStop}
              className="size-8 rounded-xl"
            >
              <Square className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              variant="glow"
              aria-label="Envoyer"
              disabled={!value.trim()}
              onClick={submit}
              className="size-8 rounded-xl"
            >
              <ArrowUp className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
