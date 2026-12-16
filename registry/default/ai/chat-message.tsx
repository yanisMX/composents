import * as React from "react"
import { Bot, Check, Copy, User } from "lucide-react"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

export interface ChatMessageProps {
  role: "user" | "assistant"
  content: string
  timestamp?: string
  streaming?: boolean
  children?: React.ReactNode
  className?: string
}

export function ChatMessage({
  role,
  content,
  timestamp,
  streaming = false,
  children,
  className,
}: ChatMessageProps) {
  const [copied, setCopied] = React.useState(false)
  const isUser = role === "user"

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div
      data-slot="chat-message"
      className={cn(
        "group flex w-full gap-3",
        isUser ? "flex-row-reverse" : "flex-row",
        className
      )}
    >
      <Avatar size="sm" className="mt-0.5 shrink-0">
        <AvatarFallback
          className={cn(
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-brand/15 text-brand"
          )}
        >
          {isUser ? <User className="size-3.5" /> : <Bot className="size-3.5" />}
        </AvatarFallback>
      </Avatar>

      <div
        className={cn(
          "flex max-w-[82%] flex-col gap-1.5",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
            isUser
              ? "rounded-tr-sm bg-brand text-white"
              : "rounded-tl-sm border border-border bg-card text-card-foreground"
          )}
        >
          <p className="whitespace-pre-wrap">
            {content}
            {streaming && (
              <span
                aria-hidden="true"
                className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-brand align-middle"
              />
            )}
          </p>
          {children && <div className="mt-2.5">{children}</div>}
        </div>

        <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
          {timestamp && <span>{timestamp}</span>}
          {!isUser && !streaming && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="size-3 text-brand" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  Copier
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
