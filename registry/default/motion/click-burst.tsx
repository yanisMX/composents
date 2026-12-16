"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const DEFAULT_COLORS = ["#10b981", "#f59e0b", "#38bdf8", "var(--brand)"]
const FLY = { duration: 0.6, ease: EASE_OUT } as const
const LIFETIME_MS = 760
const STAR_PATH =
  "M12 0C12.6 7.4 16.6 11.4 24 12C16.6 12.6 12.6 16.6 12 24C11.4 16.6 7.4 12.6 0 12C7.4 11.4 11.4 7.4 12 0Z"

type Piece = {
  id: number
  x: number
  y: number
  star: boolean
  size: number
  spin: number
  color: string
  delay: number
}

type Burst = { id: number; x: number; y: number; pieces: Piece[] }

function makePieces(count: number, spread: number, colors: string[]): Piece[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5
    const distance = spread * (0.55 + Math.random() * 0.55)
    const star = index % 3 !== 2
    return {
      id: index,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      star,
      size: star ? 7 + Math.random() * 4 : 3 + Math.random() * 1.5,
      spin: (Math.random() - 0.5) * 160,
      color: colors[index % colors.length],
      delay: Math.random() * 0.06,
    }
  })
}

export interface ClickBurstProps
  extends Omit<React.ComponentPropsWithRef<"span">, "children"> {
  /** The element to burst from: a checkbox, a button, a card. Its own clicks still work. */
  children: React.ReactNode
  /** Whether a click bursts right now. Default: true */
  enabled?: boolean
  /** Where the burst starts: the click point or the wrapper's centre. Keyboard clicks always use the centre. Default: "pointer" */
  origin?: "pointer" | "center"
  /** How many pieces fly out. Default: 12 */
  count?: number
  /** How far the pieces fly, in px. Default: 34 */
  spread?: number
  /** Piece colours, any CSS colour. Default: emerald, amber, sky, and `var(--brand)` */
  colors?: string[]
}

export const ClickBurst = React.forwardRef<HTMLSpanElement, ClickBurstProps>(
  function ClickBurst(
    {
      children,
      enabled = true,
      origin = "pointer",
      count = 12,
      spread = 34,
      colors = DEFAULT_COLORS,
      className,
      onClick,
      ...props
    },
    ref
  ) {
    const reduce = useReducedMotion() ?? false
    const [bursts, setBursts] = React.useState<Burst[]>([])
    const nextId = React.useRef(0)
    const timers = React.useRef<number[]>([])

    React.useEffect(
      () => () => {
        for (const timer of timers.current) window.clearTimeout(timer)
      },
      []
    )

    const fire = (event: React.MouseEvent<HTMLSpanElement>) => {
      const box = event.currentTarget.getBoundingClientRect()
      const fromPointer = origin === "pointer" && event.detail > 0
      const x = fromPointer ? event.clientX - box.left : box.width / 2
      const y = fromPointer ? event.clientY - box.top : box.height / 2
      const id = nextId.current++
      setBursts((current) => [
        ...current,
        { id, x, y, pieces: makePieces(count, spread, colors) },
      ])
      timers.current.push(
        window.setTimeout(() => {
          setBursts((current) => current.filter((burst) => burst.id !== id))
        }, LIFETIME_MS)
      )
    }

    return (
      <span
        ref={ref}
        data-slot="click-burst"
        {...props}
        onClick={(event) => {
          onClick?.(event)
          if (enabled && !reduce && !event.defaultPrevented) fire(event)
        }}
        className={cn("relative inline-flex", className)}
      >
        {children}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          {bursts.map((burst) => (
            <span
              key={burst.id}
              className="absolute"
              style={{ left: burst.x, top: burst.y }}
            >
              {burst.pieces.map((piece) => (
                <motion.span
                  key={piece.id}
                  className="absolute"
                  style={{
                    width: piece.size,
                    height: piece.size,
                    left: -piece.size / 2,
                    top: -piece.size / 2,
                    color: piece.color,
                  }}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 0, rotate: 0 }}
                  animate={{
                    x: piece.x,
                    y: piece.y,
                    scale: [0.4, 1, 0.5],
                    opacity: [0, 1, 0],
                    rotate: piece.spin,
                  }}
                  transition={{ ...FLY, delay: piece.delay }}
                >
                  {piece.star ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="size-full"
                      fill="currentColor"
                    >
                      <path d={STAR_PATH} />
                    </svg>
                  ) : (
                    <span className="block size-full rounded-full bg-current" />
                  )}
                </motion.span>
              ))}
            </span>
          ))}
        </span>
      </span>
    )
  }
)
