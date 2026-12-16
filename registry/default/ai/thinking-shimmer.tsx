"use client"

import type { CSSProperties, ElementType, ReactNode } from "react"

import { cn } from "@/lib/utils"

export const thinkingShimmerMessages = {
  thinking: "Thinking…",
}

export type ThinkingShimmerMessages = typeof thinkingShimmerMessages

export interface ThinkingShimmerProps {
  /** Loading message shown to the user. */
  children?: ReactNode
  /** Element to render the shimmering text as. Default: "span" */
  as?: ElementType
  /** Seconds taken for one shimmer pass. Default: 1.8 */
  duration?: number
  /** Override any built-in string. */
  labels?: Partial<ThinkingShimmerMessages>
  /** Classes merged onto the shimmering text. */
  className?: string
}

const SHIMMER_KEYFRAMES =
  "@keyframes composents-text-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}" +
  "@media (prefers-reduced-motion: reduce){.composents-text-shimmer{animation:none !important}}"

/**
 * A quiet shimmer that keeps an AI agent's current status readable while work
 * continues. Respects `prefers-reduced-motion` via CSS media query.
 */
export function ThinkingShimmer({
  children,
  as: Comp = "span",
  duration = 1.8,
  labels,
  className,
}: ThinkingShimmerProps) {
  const style: CSSProperties = {
    animation: `composents-text-shimmer ${duration}s linear infinite`,
  }

  return (
    <>
      <style>{SHIMMER_KEYFRAMES}</style>
      <Comp
        data-slot="thinking-shimmer"
        style={style}
        className={cn(
          "composents-text-shimmer inline-block bg-[length:200%_100%] bg-clip-text font-medium text-transparent",
          "bg-[linear-gradient(110deg,var(--muted-foreground)_30%,var(--foreground)_50%,var(--muted-foreground)_70%)]",
          className
        )}
      >
        {children ?? labels?.thinking ?? thinkingShimmerMessages.thinking}
      </Comp>
    </>
  )
}
