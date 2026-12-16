"use client"

import * as React from "react"
import { Copy } from "lucide-react"
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const
const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const
const SPRING_LETTER = {
  type: "spring",
  stiffness: 520,
  damping: 22,
  mass: 0.6,
} as const

const EXIT = { duration: 0.12, ease: EASE_OUT } as const
const FADE_IN = { duration: 0.12, ease: EASE_OUT } as const
const DRAW = { duration: 0.28, ease: EASE_OUT, delay: 0.06 } as const

const ICON_VARIANTS = {
  enter: (reduce: boolean) => ({
    opacity: 0,
    scale: reduce ? 1 : 0.5,
    filter: reduce ? "blur(0px)" : "blur(4px)",
  }),
  center: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: (reduce: boolean) => ({
    opacity: 0,
    scale: reduce ? 1 : 0.5,
    filter: reduce ? "blur(0px)" : "blur(4px)",
    transition: EXIT,
  }),
}

type MorphGlyph = { id: number; char: string }
type MorphState = {
  text: string
  glyphs: MorphGlyph[]
  nextId: number
  enterAnchor: Map<number, number>
  leaveAnchor: Map<number, number>
  enterOrder: Map<number, number>
  leaveOrder: Map<number, number>
}

function lcsPairs(a: string[], b: string[]): [number, number][] {
  const cols = b.length + 1
  const table = new Uint16Array((a.length + 1) * cols)
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * cols + j] =
        a[i] === b[j]
          ? table[(i + 1) * cols + j + 1] + 1
          : Math.max(table[(i + 1) * cols + j], table[i * cols + j + 1])
    }
  }
  const pairs: [number, number][] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pairs.push([i, j])
      i++
      j++
    } else if (table[(i + 1) * cols + j] >= table[i * cols + j + 1]) {
      i++
    } else {
      j++
    }
  }
  return pairs
}

function nearestKept(
  index: number,
  ids: number[],
  kept: Set<number>,
  forwardFirst: boolean
) {
  const scan = (step: number) => {
    for (let k = index + step; k >= 0 && k < ids.length; k += step) {
      if (kept.has(ids[k])) return ids[k]
    }
    return undefined
  }
  return forwardFirst ? (scan(1) ?? scan(-1)) : (scan(-1) ?? scan(1))
}

function createMorph(text: string): MorphState {
  const glyphs = Array.from(text, (char, id) => ({ id, char }))
  return {
    text,
    glyphs,
    nextId: glyphs.length,
    enterAnchor: new Map(),
    leaveAnchor: new Map(),
    enterOrder: new Map(),
    leaveOrder: new Map(),
  }
}

function advanceMorph(previous: MorphState, text: string): MorphState {
  const chars = Array.from(text)
  const pairs = lcsPairs(
    previous.glyphs.map((glyph) => glyph.char),
    chars
  )
  const reuse = new Map(pairs.map(([o, n]) => [n, previous.glyphs[o].id]))
  let nextId = previous.nextId
  const glyphs = chars.map((char, index) => ({
    id: reuse.get(index) ?? nextId++,
    char,
  }))

  const kept = new Set(reuse.values())
  const oldIds = previous.glyphs.map((glyph) => glyph.id)
  const newIds = glyphs.map((glyph) => glyph.id)
  const leaveAnchor = new Map<number, number>()
  oldIds.forEach((id, index) => {
    if (kept.has(id)) return
    const anchor = nearestKept(index, oldIds, kept, true)
    if (anchor !== undefined) leaveAnchor.set(id, anchor)
  })
  const enterAnchor = new Map<number, number>()
  newIds.forEach((id, index) => {
    if (kept.has(id)) return
    const anchor = nearestKept(index, newIds, kept, false)
    if (anchor !== undefined) enterAnchor.set(id, anchor)
  })
  const enterOrder = new Map(
    newIds.filter((id) => !kept.has(id)).map((id, order) => [id, order])
  )
  const leaveOrder = new Map(
    oldIds
      .filter((id) => !kept.has(id))
      .reverse()
      .map((id, order) => [id, order])
  )
  return {
    text,
    glyphs,
    nextId,
    enterAnchor,
    leaveAnchor,
    enterOrder,
    leaveOrder,
  }
}

function drawnX(el: HTMLElement) {
  const transform = getComputedStyle(el).transform
  return transform && transform !== "none"
    ? new DOMMatrixReadOnly(transform).m41
    : 0
}

function InlineTextMorph({
  children: text,
  reduce,
}: {
  children: string
  reduce: boolean
}) {
  const [morph, setMorph] = React.useState(() => createMorph(text))
  let current = morph
  if (morph.text !== text) {
    current = advanceMorph(morph, text)
    setMorph(current)
  }

  const rootRef = React.useRef<HTMLSpanElement>(null)
  const nodes = React.useRef(new Map<number, HTMLSpanElement>())
  const layout = React.useRef(new Map<number, number>())
  const [width, setWidth] = React.useState<number>()

  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const origin = root.getBoundingClientRect().left
    const next = new Map<number, number>()
    for (const glyph of current.glyphs) {
      const el = nodes.current.get(glyph.id)
      if (el) {
        next.set(glyph.id, el.getBoundingClientRect().left - origin - drawnX(el))
      }
    }
    const before = layout.current
    layout.current = next
    setWidth(root.offsetWidth)
    if (reduce || before.size === 0) return

    const travel = (id: number) => {
      const from = before.get(id)
      const to = next.get(id)
      return from === undefined || to === undefined ? 0 : to - from
    }

    for (const glyph of current.glyphs) {
      const el = nodes.current.get(glyph.id)
      if (!el) continue
      if (before.has(glyph.id)) {
        const from = drawnX(el) - travel(glyph.id)
        if (Math.abs(from) > 0.5) animate(el, { x: [from, 0] }, SPRING_LAYOUT)
      } else {
        const anchor = current.enterAnchor.get(glyph.id)
        const from = anchor === undefined ? 0 : -travel(anchor)
        if (Math.abs(from) > 0.5) animate(el, { x: [from, 0] }, SPRING_LAYOUT)
      }
    }
    for (const [id, anchor] of current.leaveAnchor) {
      const el = nodes.current.get(id)
      const shift = travel(anchor)
      if (el && Math.abs(shift) > 0.5) {
        animate(el, { x: drawnX(el) + shift }, SPRING_LAYOUT)
      }
    }
  }, [current, reduce])

  return (
    <motion.span
      initial={false}
      animate={width === undefined ? undefined : { width }}
      transition={reduce ? { duration: 0 } : SPRING_SWAP}
      className="inline-block whitespace-pre"
    >
      <span className="sr-only">{text}</span>
      <span
        ref={rootRef}
        aria-hidden="true"
        className="relative inline-flex whitespace-pre"
      >
        <AnimatePresence initial={false} mode="popLayout" custom={current}>
          {current.glyphs.map((glyph) => (
            <motion.span
              key={glyph.id}
              ref={(node: HTMLSpanElement | null) => {
                if (node) nodes.current.set(glyph.id, node)
                else nodes.current.delete(glyph.id)
              }}
              className="inline-block"
              custom={current}
              variants={{
                enter: { opacity: 0, y: reduce ? 0 : 8 },
                shown: (m: MorphState) => {
                  const delay = reduce
                    ? 0
                    : (m.enterOrder.get(glyph.id) ?? 0) * 0.035
                  return {
                    opacity: 1,
                    y: 0,
                    transition: {
                      y: { ...SPRING_LETTER, delay },
                      opacity: { duration: 0.16, ease: EASE_OUT, delay },
                    },
                  }
                },
                gone: (m: MorphState) => {
                  const delay = reduce
                    ? 0
                    : (m.leaveOrder.get(glyph.id) ?? 0) * 0.02
                  return {
                    opacity: 0,
                    y: reduce ? 0 : 8,
                    transition: {
                      y: { ...SPRING_LETTER, delay },
                      opacity: { duration: 0.12, ease: EASE_OUT, delay },
                    },
                  }
                },
              }}
              initial="enter"
              animate="shown"
              exit="gone"
            >
              {glyph.char}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

export interface CopyButtonProps
  extends Omit<HTMLMotionProps<"button">, "children" | "value" | "onCopy"> {
  /** Text to copy, or a function that returns it at click time. */
  value: string | (() => string)
  /** Called with the copied text after it reaches the clipboard. */
  onCopy?: (value: string) => void
  /** How long the copied state holds, in milliseconds. Default: 1600 */
  timeout?: number
  /** Show "Copy" / "Copied" next to the icon. Default: false */
  showLabel?: boolean
  /** Idle label and icon-only aria-label. Default: "Copy" */
  copyLabel?: string
  /** Confirmed label and live announcement. Default: "Copied" */
  copiedLabel?: string
}

export const CopyButton = React.forwardRef<HTMLButtonElement, CopyButtonProps>(
  function CopyButton(
    {
      value,
      onCopy,
      timeout = 1600,
      showLabel = false,
      copyLabel = "Copy",
      copiedLabel = "Copied",
      className,
      onClick,
      ...rest
    },
    ref
  ) {
    const reduce = Boolean(useReducedMotion())
    const [copied, setCopied] = React.useState(false)
    const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
      undefined
    )

    React.useEffect(() => () => clearTimeout(timer.current), [])

    return (
      <>
        <motion.button
          ref={ref}
          data-slot="copy-button"
          type="button"
          aria-label={showLabel ? undefined : copyLabel}
          whileTap={reduce ? undefined : { scale: 0.95 }}
          transition={SPRING_PRESS}
          onClick={async (event) => {
            onClick?.(event)
            if (event.defaultPrevented) return
            const text = typeof value === "function" ? value() : value
            try {
              await navigator.clipboard.writeText(text)
            } catch {
              return
            }
            setCopied(true)
            onCopy?.(text)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setCopied(false), timeout)
          }}
          className={cn(
            "inline-flex h-8 cursor-pointer items-center rounded-full border px-2 text-sm font-medium transition-colors duration-200 select-none",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            "disabled:pointer-events-none disabled:opacity-50",
            copied
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            className
          )}
          {...rest}
        >
          <span
            aria-hidden="true"
            className="relative inline-flex size-4 shrink-0 items-center justify-center"
          >
            <AnimatePresence initial={false} custom={reduce}>
              <motion.span
                key={copied ? "check" : "copy"}
                custom={reduce}
                variants={ICON_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ ...SPRING_SWAP, opacity: FADE_IN }}
                className="absolute inset-0 inline-flex items-center justify-center"
              >
                {copied ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="size-4"
                  >
                    <motion.path
                      d="M4.5 12.5l5 5L19.5 7"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={reduce ? { duration: 0 } : DRAW}
                    />
                  </svg>
                ) : (
                  <Copy className="size-4" />
                )}
              </motion.span>
            </AnimatePresence>
          </span>
          {showLabel ? (
            <span className="px-1.5">
              <InlineTextMorph reduce={reduce}>
                {copied ? copiedLabel : copyLabel}
              </InlineTextMorph>
            </span>
          ) : null}
        </motion.button>
        <span aria-live="polite" className="sr-only">
          {copied ? copiedLabel : ""}
        </span>
      </>
    )
  }
)
