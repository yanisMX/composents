"use client"

import * as React from "react"
import { useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const TEXT_SHIMMER_KEYFRAMES =
  "@keyframes composents-text-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}" +
  "@media (prefers-reduced-motion: reduce){.composents-text-shimmer{animation:none !important}}"

const TEXT_SHIMMER_CLASS_NAME =
  "composents-text-shimmer bg-[length:200%_100%] bg-clip-text text-transparent bg-[linear-gradient(110deg,var(--muted-foreground)_30%,var(--foreground)_50%,var(--muted-foreground)_70%)]"

export interface TextShimmerProps {
  /** Text or inline content to illuminate with the shimmer sweep. */
  children: React.ReactNode
  /** Element to render the text as. Default: "span" */
  as?: React.ElementType
  /** Length of one shimmer sweep in seconds. Default: 2.5 */
  duration?: number
  /** Classes merged onto the text element. */
  className?: string
  /** Inline styles merged onto the text element. */
  style?: React.CSSProperties
}

export function TextShimmer({
  children,
  as: Comp = "span",
  duration = 2.5,
  className,
  style,
}: TextShimmerProps) {
  const reduce = useReducedMotion() ?? false

  return (
    <>
      <style>{TEXT_SHIMMER_KEYFRAMES}</style>
      <Comp
        data-slot="text-shimmer"
        style={{
          ...(reduce
            ? undefined
            : { animation: `composents-text-shimmer ${duration}s linear infinite` }),
          ...style,
        }}
        className={cn(
          "inline-block",
          reduce ? "text-muted-foreground" : TEXT_SHIMMER_CLASS_NAME,
          className
        )}
      >
        {children}
      </Comp>
    </>
  )
}
