"use client"

import * as React from "react"
import { useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const DEFAULT_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$?/"

export interface TextScrambleProps {
  /** Final text revealed by the scramble animation. */
  text: string
  /** Maximum animation duration in milliseconds. */
  duration?: number
  /** Characters sampled while unresolved positions are scrambling. */
  glyphs?: string
  /** Replay animation on initial mount as well. Default: false */
  scrambleOnMount?: boolean
  /** Classes merged onto the root element. */
  className?: string
  /** Inline styles for the root element. */
  style?: React.CSSProperties
}

export function TextScramble({
  text,
  duration,
  glyphs = DEFAULT_GLYPHS,
  scrambleOnMount = false,
  className,
  style,
}: TextScrambleProps) {
  const reduce = useReducedMotion() ?? false
  const [display, setDisplay] = React.useState(text)
  const mounted = React.useRef(false)

  React.useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      if (!scrambleOnMount) {
        setDisplay(text)
        return
      }
    }

    if (reduce || !glyphs) {
      setDisplay(text)
      return
    }

    const characters = text.split("")
    const startedAt = performance.now()
    const animationDuration =
      duration ?? Math.min(760, Math.max(420, characters.length * 32))
    let frame = 0
    let lastUpdate = 0

    const tick = (now: number) => {
      if (now - lastUpdate >= 40) {
        lastUpdate = now
        const progress = Math.min((now - startedAt) / animationDuration, 1)
        const settled = Math.floor(progress * characters.length)
        setDisplay(
          characters
            .map((character, index) => {
              if (index < settled || character === " ") return character
              return glyphs[Math.floor(Math.random() * glyphs.length)]
            })
            .join("")
        )
      }

      if (now - startedAt < animationDuration) {
        frame = requestAnimationFrame(tick)
      } else {
        setDisplay(text)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [duration, glyphs, reduce, scrambleOnMount, text])

  return (
    <span
      data-slot="text-scramble"
      className={cn("inline-block whitespace-pre", className)}
      style={style}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{reduce ? text : display}</span>
    </span>
  )
}
