"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import { LayoutGroup, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

export interface Segment {
  value: string
  label: string
  /** Optional content after the label, such as a badge or icon. */
  accessory?: React.ReactNode
}

export interface SegmentedControlProps {
  options: Segment[]
  /** Controlled active segment value. */
  value?: string
  /** Initial active segment value when uncontrolled. Defaults to the first option. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  label?: string
  /** Called when the pointer or focus reaches an option, before it is chosen. */
  onOptionIntent?: (value: string) => void
  /** Stretch to the container's width and share it equally between the segments. */
  fullWidth?: boolean
  className?: string
}

const SPRING_MORPH = {
  type: "spring" as const,
  visualDuration: 0.28,
  bounce: 0.12,
}

/**
 * Spring-gliding segmented control with shared-element selection pill, roving-tabindex keyboard
 * navigation, and horizontal scroll with dynamic edge fades when options overflow.
 */
export function SegmentedControl({
  options,
  value: controlledValue,
  defaultValue,
  onValueChange,
  label,
  onOptionIntent,
  fullWidth = false,
  className,
}: SegmentedControlProps) {
  const id = React.useId()
  const reduced = useReducedMotion() ?? false
  const track = React.useRef<HTMLDivElement>(null)
  const [internal, setInternal] = React.useState(
    () => defaultValue ?? options[0]?.value ?? ""
  )

  const value = controlledValue !== undefined ? controlledValue : internal

  const select = React.useCallback(
    (next: string) => {
      if (controlledValue === undefined) setInternal(next)
      onValueChange?.(next)
    },
    [controlledValue, onValueChange]
  )

  // When options overflow the container, fade only the side with more content to reveal.
  React.useLayoutEffect(() => {
    const node = track.current
    if (!node) return
    const edges = () => {
      const rest = node.scrollWidth - node.clientWidth - node.scrollLeft
      node.toggleAttribute("data-fade-start", node.scrollLeft > 1)
      node.toggleAttribute("data-fade-end", rest > 1)
    }
    edges()
    node.addEventListener("scroll", edges, { passive: true })
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(edges)
    observer?.observe(node)
    return () => {
      node.removeEventListener("scroll", edges)
      observer?.disconnect()
    }
  }, [options.length])

  // Keep the selected option scrolled cleanly into view, clearing the fade mask.
  const first = React.useRef(true)
  React.useEffect(() => {
    const node = track.current
    const button = node?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!node || !button || node.scrollWidth <= node.clientWidth) {
      first.current = false
      return
    }
    const room = 20
    const start = button.offsetLeft - room
    const end = button.offsetLeft + button.offsetWidth + room - node.clientWidth
    const left =
      node.scrollLeft > start
        ? start
        : node.scrollLeft < end
          ? end
          : node.scrollLeft
    if (left !== node.scrollLeft) {
      node.scrollTo({
        left: Math.max(0, left),
        behavior: first.current || reduced ? "auto" : "smooth",
      })
    }
    first.current = false
  }, [value, reduced])

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  )

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1
    const target =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? selectedIndex === last
          ? 0
          : selectedIndex + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? selectedIndex === 0
            ? last
            : selectedIndex - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1
    if (target < 0 || !options[target]) return
    event.preventDefault()
    const nextVal = options[target].value
    select(nextVal)
    const escaped =
      typeof CSS !== "undefined" && CSS.escape ? CSS.escape(nextVal) : nextVal
    track.current
      ?.querySelector<HTMLElement>(`[data-value="${escaped}"]`)
      ?.focus({ preventScroll: true })
  }

  return (
    <div
      data-slot="segmented-control"
      role="group"
      aria-label={label}
      data-full-width={fullWidth || undefined}
      className={cn(
        "min-w-0 max-w-full shrink rounded-xl border border-border bg-muted",
        fullWidth ? "flex w-full" : "inline-flex",
        className
      )}
    >
      <LayoutGroup id={id}>
        <motion.div
          ref={track}
          layoutScroll
          className={cn(
            "isolate flex min-w-0 gap-0.5 overflow-x-auto overscroll-x-contain rounded-[inherit] p-[3px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "[--fade-start:0px] [--fade-end:0px] data-[fade-start]:[--fade-start:20px] data-[fade-end]:[--fade-end:20px]",
            "[mask-image:linear-gradient(to_right,transparent,currentColor_var(--fade-start),currentColor_calc(100%-var(--fade-end)),transparent)]",
            fullWidth && "flex-1"
          )}
        >
          {options.map((option, index) => {
            const isSelected = value === option.value
            return (
              <button
                key={option.value}
                id={`${id}-${option.value}`}
                type="button"
                data-value={option.value}
                aria-pressed={isSelected}
                tabIndex={index === selectedIndex ? 0 : -1}
                onClick={() => select(option.value)}
                onKeyDown={onKeyDown}
                onPointerEnter={
                  onOptionIntent
                    ? () => onOptionIntent(option.value)
                    : undefined
                }
                onFocus={
                  onOptionIntent
                    ? () => onOptionIntent(option.value)
                    : undefined
                }
                className={cn(
                  "relative min-h-9 cursor-pointer whitespace-nowrap rounded-[8px] border-0 bg-transparent px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 max-[380px]:px-2.5",
                  fullWidth ? "min-w-max flex-1" : "flex-none",
                  isSelected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground active:text-foreground"
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="selection"
                    layoutDependency={value}
                    transition={reduced ? { duration: 0 } : SPRING_MORPH}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[inherit] border border-border bg-card shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {option.label}
                  {option.accessory}
                </span>
              </button>
            )
          })}
        </motion.div>
      </LayoutGroup>
    </div>
  )
}

export default SegmentedControl
