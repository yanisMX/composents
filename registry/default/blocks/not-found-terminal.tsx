"use client"

import {
  motion,
  type Transition,
  useReducedMotion,
} from "motion/react"
import { type ElementType, useEffect, useState } from "react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const

const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

// Faster than a headline reveal so each terminal line reads as typed.
const TYPE_SPRING = { stiffness: 320, damping: 30, mass: 0.6 } as const

export const notFoundTerminalMessages = {
  title: "Page not found",
  description:
    "The page you are looking for moved, vanished, or never existed.",
  homeLabel: "Back home",
  browseLabel: "Browse components",
  terminalError: "cd: no such file or directory: {path}",
}

export type NotFoundTerminalMessages = typeof notFoundTerminalMessages

export interface NotFoundTerminalProps {
  /** Classes merged onto the root element. */
  className?: string
  /** The status code printed by the terminal. Default: "404" */
  code?: string
  /** Heading under the terminal window. Default: "Page not found" */
  title?: string
  /** Supporting line under the heading. */
  description?: string
  /** Link for the primary button. Default: "/" */
  homeHref?: string
  /** Text of the primary button. Default: "Back home" */
  homeLabel?: string
  /** Link for the secondary button. Default: "/components" */
  browseHref?: string
  /** Text of the secondary button. Default: "Browse components" */
  browseLabel?: string
  /** Path shown in the simulated cd command. Default: "/page" */
  commandPath?: string
  /** Title shown in the terminal titlebar. Default: "~/app" */
  promptTitle?: string
  /** Override any built-in string. Explicit props still win. */
  labels?: Partial<NotFoundTerminalMessages>
}

function useHoverCapable() {
  const [canHover, setCanHover] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () => setCanHover(mq.matches)
    update()
    mq.addEventListener?.("change", update)
    return () => mq.removeEventListener?.("change", update)
  }, [])

  return canHover
}

type WordGroup = { text: string; trailing: string }

function toWordGroups(line: string): WordGroup[] {
  const chunks = line.match(/\S+\s*|\s+/g) ?? []
  return chunks.map((chunk) => {
    const text = chunk.replace(/\s+$/, "")
    return { text, trailing: chunk.slice(text.length) }
  })
}

function TerminalLineReveal({
  text,
  as: Comp = "p",
  stagger = 0.018,
  delay = 0,
  blur = 6,
  reduce,
  className,
}: {
  text: string
  as?: ElementType
  stagger?: number
  delay?: number
  blur?: number
  reduce: boolean
  className?: string
}) {
  let unitIndex = 0
  const groups = toWordGroups(text)
  const groupCounts = new Map<string, number>()

  const renderChar = (char: string, keyPrefix: string, charIndex: number) => {
    const d = delay + unitIndex * stagger
    unitIndex += 1
    const initial = reduce
      ? { opacity: 0 }
      : { y: 0, opacity: 0, filter: `blur(${blur}px)` }
    const animate = reduce
      ? { opacity: 1 }
      : { y: 0, opacity: 1, filter: "blur(0px)" }
    const transition: Transition = reduce
      ? { opacity: { duration: 0.25, ease: EASE_OUT, delay: d * 0.3 } }
      : {
          y: { type: "spring" as const, ...TYPE_SPRING, delay: d },
          opacity: { duration: 0.5, ease: EASE_OUT, delay: d },
          filter: { duration: 0.65, ease: EASE_OUT, delay: d },
        }

    return (
      <motion.span
        key={`${keyPrefix}-${charIndex}`}
        initial={initial}
        animate={animate}
        transition={transition}
        className="inline-block whitespace-pre will-change-transform"
      >
        {char}
      </motion.span>
    )
  }

  return (
    <Comp className={cn("block", className)}>
      {groups.map((group) => {
        const whole = group.text + group.trailing
        const count = groupCounts.get(whole) ?? 0
        groupCounts.set(whole, count + 1)
        const groupKey = `${whole}-${count}`
        return (
          <span key={groupKey} className="inline-block whitespace-pre">
            {Array.from(whole).map((char, index) =>
              renderChar(char, groupKey, index)
            )}
          </span>
        )
      })}
    </Comp>
  )
}

/**
 * A 404 / Not Found block featuring a terminal window that types out a failed
 * `cd` command and status code with a blinking caret, paired with dual CTAs.
 */
export function NotFoundTerminal({
  className,
  code = "404",
  title,
  description,
  homeHref = "/",
  homeLabel,
  browseHref = "/components",
  browseLabel,
  commandPath = "/page",
  promptTitle = "~/app",
  labels,
}: NotFoundTerminalProps) {
  const reduce = useReducedMotion() ?? false
  const canHover = useHoverCapable()
  const whileTap = reduce ? undefined : { scale: 0.96 }
  const whileHover = reduce || !canHover ? undefined : { scale: 1.02 }

  const errorTemplate =
    labels?.terminalError ?? notFoundTerminalMessages.terminalError
  const terminalError = errorTemplate.replace(/\{path\}/g, commandPath)
  const resolvedTitle = title ?? labels?.title ?? notFoundTerminalMessages.title
  const resolvedDescription =
    description ?? labels?.description ?? notFoundTerminalMessages.description
  const resolvedHomeLabel =
    homeLabel ?? labels?.homeLabel ?? notFoundTerminalMessages.homeLabel
  const resolvedBrowseLabel =
    browseLabel ?? labels?.browseLabel ?? notFoundTerminalMessages.browseLabel

  return (
    <div
      data-slot="not-found-terminal"
      className={cn(
        "flex min-h-[420px] w-full flex-col items-center justify-center gap-8 px-4 text-center",
        className
      )}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-card text-left text-card-foreground shadow-lg">
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/40 px-4 py-3">
          <span className="size-3 rounded-full bg-rose-500/80" />
          <span className="size-3 rounded-full bg-amber-400/80" />
          <span className="size-3 rounded-full bg-emerald-500/80" />
          <span className="ml-2 font-mono text-xs text-muted-foreground">
            {promptTitle}
          </span>
        </div>
        <div className="space-y-1.5 p-4 font-mono text-sm leading-relaxed">
          <TerminalLineReveal
            as="p"
            stagger={0.018}
            blur={6}
            reduce={reduce}
            className="text-foreground/90"
            text={`$ cd ${commandPath}`}
          />
          <TerminalLineReveal
            as="p"
            stagger={0.012}
            delay={0.45}
            blur={6}
            reduce={reduce}
            className="text-destructive"
            text={terminalError}
          />
          <p className="flex items-center text-foreground/90">
            <TerminalLineReveal
              as="span"
              stagger={0.018}
              delay={1.1}
              blur={6}
              reduce={reduce}
              text={`$ status ${code}`}
            />
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-[1.1em] w-[0.55ch] translate-y-[0.12em] bg-foreground/80 motion-safe:animate-pulse"
            />
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <p className="text-lg font-medium text-foreground">{resolvedTitle}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {resolvedDescription}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <motion.a
          href={homeHref}
          whileTap={whileTap}
          whileHover={whileHover}
          transition={SPRING_PRESS}
          className="inline-flex h-11 select-none items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {resolvedHomeLabel}
        </motion.a>
        <motion.a
          href={browseHref}
          whileTap={whileTap}
          whileHover={whileHover}
          transition={SPRING_PRESS}
          className="inline-flex h-11 select-none items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {resolvedBrowseLabel}
        </motion.a>
      </div>
    </div>
  )
}
