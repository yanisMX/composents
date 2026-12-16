"use client"

// Adapted from Arc UI (MIT License, https://uiarc.dev/components/metric-card) — normalized for @composents

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type Variants,
} from "motion/react"
import { NumberTicker } from "@/components/motion/number-ticker"

import { cn } from "@/lib/utils"

const motionTokens = {
  duration: {
    instant: 0.1,
    fast: 0.15,
    exit: 0.14,
    standard: 0.2,
    considered: 0.36,
  },
  ease: { enter: [0.16, 1, 0.3, 1], standard: [0.22, 1, 0.36, 1] },
  spring: {
    snappy: { type: "spring", visualDuration: 0.2, bounce: 0 },
    smooth: { type: "spring", visualDuration: 0.3, bounce: 0 },
    morph: { type: "spring", visualDuration: 0.3, bounce: 0 },
  },
  stagger: { char: 0.016, line: 0.08, item: 0.035 },
  blur: { subtle: 2, soft: 4 },
} as const

const styles = {
  card: "min-w-0 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs max-[380px]:p-4",
  top: "mb-8 flex items-center justify-between gap-3 max-[380px]:mb-6 max-[380px]:flex-wrap max-[380px]:items-start",
  label: "text-sm text-muted-foreground",
  change:
    "inline-flex shrink-0 rounded-full border border-border px-2 py-[3px] text-sm text-muted-foreground tabular-nums transition-colors duration-150 data-[trend=down]:border-transparent data-[trend=down]:bg-destructive/10 data-[trend=down]:text-destructive data-[trend=up]:border-transparent data-[trend=up]:bg-emerald-500/10 data-[trend=up]:text-emerald-700 motion-reduce:transition-none dark:data-[trend=up]:text-emerald-400",
  value: "text-3xl leading-none font-medium tracking-tight text-foreground",
  context: "mt-4 text-sm leading-relaxed text-muted-foreground",
  swap: "relative inline-flex max-w-full overflow-x-clip align-top whitespace-nowrap [&>[data-text]]:inline-block",
  swapBlock: "relative block max-w-full [&>[data-text]]:block",
  sizer:
    "pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap",
} as const

export interface MetricCardProps {
  label: string
  value: number
  suffix?: string
  context: string
  change?: string
  className?: string
}

/** Copy that holds a number enters from the side it moved toward: a larger value rises from below, a smaller one drops from above. */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.soft}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: motionTokens.duration.standard,
      ease: [...motionTokens.ease.enter],
    },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: {
      duration: motionTokens.duration.fast,
      ease: [...motionTokens.ease.standard],
    },
  }),
}
const fade: Variants = {
  hidden: { opacity: 0, y: 0, filter: "blur(0px)" },
  shown: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: motionTokens.duration.instant },
  },
  gone: {
    opacity: 0,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: motionTokens.duration.instant },
  },
}
const amountIn = (text: string) =>
  Number(text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/)?.[0] ?? NaN)

/** New copy rises in while the old copy leaves; `morph` springs the wrapper to the new text's width instead of letting it snap. */
function Swap({
  text,
  morph = false,
  block = false,
}: {
  text: string
  morph?: boolean
  block?: boolean
}) {
  const reduceMotion = !!useReducedMotion()
  const sizer = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | "auto">("auto")
  const [shown, setShown] = useState({ text, direction: 1 })
  if (shown.text !== text)
    setShown({
      text,
      direction: amountIn(text) < amountIn(shown.text) ? -1 : 1,
    })
  useEffect(() => {
    const node = sizer.current
    if (!node || typeof ResizeObserver === "undefined") return
    let measured: string | null = null
    // Layout size, not the transformed rect, so a scaling parent never leaves the text clipped. Only a new text springs; font loads jump.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth
      if (
        next &&
        measured !== null &&
        measured !== node.textContent &&
        !reduceMotion
      )
        animate(width, next, motionTokens.spring.morph)
      else width.jump(next || "auto")
      measured = next ? node.textContent : null
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [morph, reduceMotion, width])
  return (
    <motion.span
      className={block ? styles.swapBlock : styles.swap}
      style={morph ? { width } : undefined}
    >
      {morph && (
        <span ref={sizer} className={styles.sizer} aria-hidden="true">
          {text}
        </span>
      )}
      <AnimatePresence
        mode="popLayout"
        initial={false}
        custom={shown.direction}
      >
        <motion.span
          key={text}
          data-text=""
          custom={shown.direction}
          variants={reduceMotion ? fade : rise}
          initial="hidden"
          animate="shown"
          exit="gone"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  )
}

export function MetricCard({
  label,
  value,
  suffix,
  context,
  change,
  className,
}: MetricCardProps) {
  const reduceMotion = !!useReducedMotion()
  return (
    <article className={cn(styles.card, className)}>
      <div className={styles.top}>
        <span className={styles.label}>
          <Swap text={label} block />
        </span>
        <AnimatePresence initial={false}>
          {change && (
            <motion.small
              key="change"
              className={styles.change}
              data-trend={
                /^[+]/.test(change)
                  ? "up"
                  : /^[-−]/.test(change)
                    ? "down"
                    : undefined
              }
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.96,
                transition: {
                  duration: motionTokens.duration.fast,
                  ease: [...motionTokens.ease.standard],
                },
              }}
              transition={
                reduceMotion ? { duration: 0 } : motionTokens.spring.snappy
              }
            >
              <Swap text={change} morph />
            </motion.small>
          )}
        </AnimatePresence>
      </div>
      <NumberTicker value={value} suffix={suffix} className={styles.value} />
      <p className={styles.context}>
        <Swap text={context} block />
      </p>
    </article>
  )
}
