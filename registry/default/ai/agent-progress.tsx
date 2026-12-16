"use client"

import { motion, useReducedMotion } from "motion/react"
import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"

const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const

const GRID_CELLS = [
  { id: "top-left", delay: 0 },
  { id: "top-center", delay: 0.14 },
  { id: "top-right", delay: 0.28 },
  { id: "middle-left", delay: 0.42 },
  { id: "middle-center", delay: 0.56 },
  { id: "middle-right", delay: 0.7 },
  { id: "bottom-left", delay: 0.84 },
  { id: "bottom-center", delay: 0.98 },
  { id: "bottom-right", delay: 1.12 },
] as const

export const agentProgressMessages = {
  churning: "Churning",
  inProgress: "{label}, in progress",
}

export type AgentProgressMessages = typeof agentProgressMessages

export interface AgentProgressProps {
  /** Verb describing the agent's current activity. Default: "Churning" */
  label?: string
  /** Controlled elapsed time in seconds. */
  elapsedSeconds?: number
  /** Starting time for the internal timer, in seconds. Default: 0 */
  initialSeconds?: number
  /** Whether the internal timer should advance. Ignored when `elapsedSeconds` is provided. Default: true */
  running?: boolean
  /** Override any built-in string. `{label}` fills `inProgress`. */
  labels?: Partial<AgentProgressMessages>
  /** Classes merged onto the root element. */
  className?: string
}

function formatElapsed(totalSeconds: number) {
  const safeSeconds = Math.max(0, totalSeconds)
  const minutes = Math.floor(safeSeconds / 60)
  const remainder = safeSeconds % 60
  const seconds = remainder.toFixed(1)
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`
}

/**
 * A compact 3x3 activity glyph, action verb, and live tabular timer for
 * longer-running agent work.
 */
export function AgentProgress({
  label: labelProp,
  elapsedSeconds,
  initialSeconds = 0,
  running = true,
  labels,
  className,
}: AgentProgressProps) {
  const label =
    labelProp ?? labels?.churning ?? agentProgressMessages.churning
  const inProgressTemplate =
    labels?.inProgress ?? agentProgressMessages.inProgress
  const ariaLabel = inProgressTemplate.replace(/\{label\}/g, label)

  const reduce = useReducedMotion() ?? false
  const [internalSeconds, setInternalSeconds] = useState(initialSeconds)

  useEffect(() => {
    if (elapsedSeconds !== undefined || !running) return

    const startedAt = performance.now() - initialSeconds * 1000
    const timer = window.setInterval(() => {
      setInternalSeconds((performance.now() - startedAt) / 1000)
    }, 100)

    return () => window.clearInterval(timer)
  }, [elapsedSeconds, initialSeconds, running])

  const elapsed = elapsedSeconds ?? internalSeconds

  return (
    <span
      data-slot="agent-progress"
      role="status"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-3 font-mono text-sm text-muted-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-5 shrink-0 grid-cols-3 gap-[2px]"
      >
        {GRID_CELLS.map(({ id, delay }) => (
          <motion.span
            key={id}
            className="rounded-[1px] bg-current"
            animate={
              reduce
                ? { opacity: [0.35, 0.8, 0.35] }
                : {
                    opacity: [0.28, 1, 0.28],
                    scale: [0.72, 1, 0.72],
                  }
            }
            transition={{
              duration: 1.55,
              ease: EASE_IN_OUT,
              repeat: Infinity,
              delay,
            }}
          />
        ))}
      </span>
      <span className="font-sans font-medium">{label}</span>
      <span
        aria-hidden="true"
        className="tabular-nums text-muted-foreground/70"
      >
        {formatElapsed(elapsed)}
      </span>
    </span>
  )
}
