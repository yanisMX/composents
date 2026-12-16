"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react"
import { Check, Minus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"

/** true is included, false is not, "partial" is limited, and a string prints as text (a limit or price). */
export type ComparisonValue =
  | boolean
  | "partial"
  | string
  | { value: boolean | "partial" | string; note?: string }

export interface ComparisonColumn {
  id: string
  name: string
  /** A short line under the name, such as a price. */
  caption?: string
  /** Highlighted product column. Gets the tinted band and stays visible on narrow screens. */
  highlight?: boolean
}

export interface ComparisonRow {
  id: string
  feature: string
  /** Secondary text under the feature name. */
  hint?: string
  values: Record<string, ComparisonValue>
}

export interface ComparisonSection {
  id: string
  title: string
  rows: ComparisonRow[]
}

export interface ComparisonCta {
  label: string
  href?: string
  onClick?: () => void
  doneLabel?: string
}

export interface ComparisonTableProps {
  title?: string
  description?: string
  columns?: ComparisonColumn[]
  sections?: ComparisonSection[]
  /** Hide rows where every visible column has the same value (controlled). */
  differencesOnly?: boolean
  defaultDifferencesOnly?: boolean
  onDifferencesOnlyChange?: (value: boolean) => void
  /** Competitor shown beside the highlighted column in narrow mode (controlled). */
  compareWith?: string
  onCompareWithChange?: (id: string) => void
  /** Call to action in the highlighted column. Pass null to hide it. */
  cta?: ComparisonCta | null
  /** Offset for the sticky header, such as the height of a fixed site header. Defaults to 0. */
  stickyTop?: number
  /** Caps the table height and scrolls it inside the block, with the header sticking to its top. */
  maxHeight?: number | string
  /** Width below which the table stacks into a two-column comparison. Defaults to 640. */
  stackBelow?: number
  className?: string
}

const DEFAULT_COLUMNS: ComparisonColumn[] = [
  { id: "relay", name: "Relay", caption: "$10 per seat", highlight: true },
  { id: "suite", name: "Legacy suite", caption: "$24 per seat" },
  { id: "sheets", name: "Spreadsheets", caption: "Free" },
  { id: "point", name: "Point tools", caption: "$16 per seat" },
]

const DEFAULT_SECTIONS: ComparisonSection[] = [
  {
    id: "planning",
    title: "Planning",
    rows: [
      {
        id: "projects",
        feature: "Projects",
        values: {
          relay: "Unlimited",
          suite: "Up to 50",
          sheets: "Unlimited",
          point: "Up to 10",
        },
      },
      {
        id: "roadmaps",
        feature: "Timelines and roadmaps",
        values: {
          relay: true,
          suite: true,
          sheets: false,
          point: { value: "partial", note: "Timeline only" },
        },
      },
      {
        id: "dependencies",
        feature: "Dependencies",
        hint: "Blocked work moves when its blocker does",
        values: { relay: true, suite: true, sheets: false, point: false },
      },
      {
        id: "templates",
        feature: "Templates",
        values: {
          relay: true,
          suite: true,
          sheets: { value: "partial", note: "Manual copies" },
          point: true,
        },
      },
    ],
  },
  {
    id: "collaboration",
    title: "Collaboration",
    rows: [
      {
        id: "realtime",
        feature: "Real-time editing",
        values: { relay: true, suite: false, sheets: true, point: true },
      },
      {
        id: "guests",
        feature: "Free guest access",
        values: {
          relay: true,
          suite: false,
          sheets: true,
          point: { value: "partial", note: "Five guests" },
        },
      },
      {
        id: "comments",
        feature: "Comments and mentions",
        values: { relay: true, suite: true, sheets: true, point: true },
      },
      {
        id: "offline",
        feature: "Offline mode",
        hint: "Edits sync when you reconnect",
        values: {
          relay: true,
          suite: false,
          sheets: { value: "partial", note: "Desktop only" },
          point: false,
        },
      },
    ],
  },
  {
    id: "automation",
    title: "Automation",
    rows: [
      {
        id: "rules",
        feature: "Rules and triggers",
        values: {
          relay: true,
          suite: true,
          sheets: false,
          point: { value: "partial", note: "Paid add-on" },
        },
      },
      {
        id: "ai",
        feature: "AI summaries",
        values: { relay: true, suite: false, sheets: false, point: false },
      },
      {
        id: "api",
        feature: "Public API",
        values: { relay: true, suite: true, sheets: true, point: true },
      },
    ],
  },
  {
    id: "security",
    title: "Security",
    rows: [
      {
        id: "sso",
        feature: "SAML single sign-on",
        values: {
          relay: true,
          suite: true,
          sheets: { value: "partial", note: "Enterprise" },
          point: false,
        },
      },
      {
        id: "audit",
        feature: "Audit log",
        values: { relay: true, suite: true, sheets: false, point: false },
      },
      {
        id: "residency",
        feature: "EU data residency",
        values: {
          relay: true,
          suite: { value: "partial", note: "Enterprise" },
          sheets: true,
          point: false,
        },
      },
    ],
  },
]

const DEFAULT_CTA: ComparisonCta = {
  label: "Start free trial",
  doneLabel: "Trial started",
}

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1]
const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.7,
}
const SPRING_SMOOTH: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 32,
  mass: 0.9,
}
const SPRING_MORPH: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
}

function useControllable<T>(
  value: T | undefined,
  initial: T,
  onChange?: (next: T) => void
) {
  const [inner, setInner] = React.useState(initial)
  const current = value !== undefined ? value : inner
  const set = (next: T) => {
    if (value === undefined) setInner(next)
    onChange?.(next)
  }
  return [current, set] as const
}

function normalizeValue(value: ComparisonValue | undefined) {
  if (value === undefined) return { value: false as const, note: undefined }
  if (typeof value === "object") return value
  return { value, note: undefined }
}

function keyOfValue(value: ComparisonValue | undefined) {
  const item = normalizeValue(value)
  return `${item.value}`
}

function Mark({
  value,
  own,
  index,
  reduced,
}: {
  value: ComparisonValue | undefined
  own: boolean
  index: number
  reduced: boolean
}) {
  const { value: v, note } = normalizeValue(value)

  if (typeof v === "string" && v !== "partial") {
    return (
      <span
        className={cn(
          "text-xs font-medium",
          own ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {v}
      </span>
    )
  }

  if (v === true) {
    return (
      <span className="inline-flex flex-col items-center justify-center gap-0.5">
        <svg
          width="22"
          height="22"
          viewBox="0 0 22 22"
          aria-hidden="true"
          className={cn(own ? "text-brand" : "text-foreground/75")}
        >
          <circle
            cx="11"
            cy="11"
            r="10"
            className={cn(own ? "fill-brand/15" : "fill-muted")}
          />
          <motion.path
            d="M6.6 11.3l3 3 5.9-6.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 1 }}
            transition={{
              duration: 0.34,
              ease: EASE_ENTER,
              delay: own ? 0.05 + Math.min(index, 12) * 0.03 : 0,
            }}
          />
        </svg>
        <span className="sr-only">Included</span>
      </span>
    )
  }

  if (v === "partial") {
    return (
      <span className="inline-flex flex-col items-center justify-center gap-1 text-center">
        <svg
          width="20"
          height="20"
          viewBox="0 0 22 22"
          aria-hidden="true"
          className="text-muted-foreground"
        >
          <circle
            cx="11"
            cy="11"
            r="9.25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path d="M11 1.75a9.25 9.25 0 0 1 0 18.5z" fill="currentColor" />
        </svg>
        <span className="sr-only">Partial</span>
        {note && (
          <span className="text-[11px] leading-tight text-muted-foreground">
            {note}
          </span>
        )}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center justify-center">
      <Minus
        className="size-4 text-muted-foreground/45"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="sr-only">Not included</span>
    </span>
  )
}

export function ComparisonTable({
  title = "How Relay compares",
  description = "Everything a growing team needs, without the enterprise price or spreadsheet sprawl.",
  columns = DEFAULT_COLUMNS,
  sections = DEFAULT_SECTIONS,
  differencesOnly: differencesProp,
  defaultDifferencesOnly = false,
  onDifferencesOnlyChange,
  compareWith: compareProp,
  onCompareWithChange,
  cta = DEFAULT_CTA,
  stickyTop = 0,
  maxHeight,
  stackBelow = 640,
  className,
}: ComparisonTableProps = {}) {
  const reduced = Boolean(useReducedMotion())
  const uid = React.useId()
  const rootRef = React.useRef<HTMLElement>(null)
  const [narrow, setNarrow] = React.useState(false)
  const [differencesOnly, setDifferencesOnly] = useControllable(
    differencesProp,
    defaultDifferencesOnly,
    onDifferencesOnlyChange
  )

  const own = columns.find((column) => column.highlight) ?? columns[0]!
  const others = columns.filter((column) => column !== own)
  const [compareWith, setCompareWith] = useControllable(
    compareProp,
    others[0]?.id ?? own.id,
    onCompareWithChange
  )
  const [ctaDone, setCtaDone] = React.useState(false)

  React.useEffect(() => {
    const node = rootRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setNarrow(entry.contentRect.width < stackBelow)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [stackBelow])

  const visible = narrow
    ? columns.filter((column) => column === own || column.id === compareWith)
    : columns

  const differs = (values: Record<string, ComparisonValue>) =>
    new Set(visible.map((column) => keyOfValue(values[column.id]))).size > 1

  const gridTemplateColumns = narrow
    ? `minmax(8.5rem, 1.15fr) repeat(${visible.length}, minmax(0, 1fr))`
    : `minmax(12rem, 1.45fr) repeat(${visible.length}, minmax(0, 1fr))`

  let rowIndex = 0

  return (
    <section
      ref={rootRef}
      data-slot="comparison-table"
      aria-labelledby={`${uid}-title`}
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
        className
      )}
    >
      <header className="flex flex-col justify-between gap-4 border-b border-border px-5 py-6 sm:flex-row sm:items-end sm:px-7">
        <div className="max-w-lg space-y-1.5">
          <h2
            id={`${uid}-title`}
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            {title}
          </h2>
          {description && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        <label
          htmlFor={`${uid}-diff-switch`}
          className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground select-none"
        >
          <span>Only differences</span>
          <Switch
            id={`${uid}-diff-switch`}
            checked={differencesOnly}
            onCheckedChange={setDifferencesOnly}
          />
        </label>
      </header>

      {narrow && others.length > 1 && (
        <div
          role="group"
          aria-label={`Compare ${own.name} with`}
          className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/35 px-4 py-2.5"
        >
          <span className="mr-1 text-xs text-muted-foreground">
            Compare with:
          </span>
          <LayoutGroup id={`${uid}-picker`}>
            {others.map((column) => {
              const active = column.id === compareWith
              return (
                <button
                  key={column.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCompareWith(column.id)}
                  className={cn(
                    "relative cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="pick"
                      transition={reduced ? { duration: 0 } : SPRING_MORPH}
                      className="absolute inset-0 rounded-full border border-border bg-background shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{column.name}</span>
                </button>
              )
            })}
          </LayoutGroup>
        </div>
      )}

      <div
        style={
          maxHeight !== undefined
            ? { maxHeight, overflowY: "auto" }
            : undefined
        }
        tabIndex={maxHeight !== undefined ? 0 : undefined}
        aria-label={maxHeight !== undefined ? title : undefined}
        role={maxHeight !== undefined ? "region" : undefined}
        className="w-full overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <div role="table" aria-labelledby={`${uid}-title`} className="w-full">
          <div
            role="rowgroup"
            style={{ top: stickyTop }}
            className="sticky z-20 border-b border-border bg-card/95 backdrop-blur-sm"
          >
            <div
              role="row"
              style={{ gridTemplateColumns }}
              className="grid items-stretch"
            >
              <div
                role="columnheader"
                className="flex items-end px-5 py-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:px-7"
              >
                <span className="sr-only">Feature</span>
                Features
              </div>

              {visible.map((column) => {
                const isOwn = column === own
                return (
                  <div
                    key={isOwn ? "own" : narrow ? "other" : column.id}
                    role="columnheader"
                    className={cn(
                      "relative flex flex-col items-center justify-center border-l border-border/70 px-3 py-4 text-center",
                      isOwn && "bg-brand/[0.07]"
                    )}
                  >
                    {isOwn && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-brand"
                      />
                    )}
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={column.id}
                        initial={
                          reduced ? { opacity: 0 } : { opacity: 0, y: 6 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          reduced ? { opacity: 0 } : { opacity: 0, y: -6 }
                        }
                        transition={reduced ? { duration: 0 } : SPRING_SMOOTH}
                        className="flex flex-col items-center gap-0.5"
                      >
                        <span
                          className={cn(
                            "text-sm font-semibold tracking-tight",
                            isOwn ? "text-brand" : "text-foreground"
                          )}
                        >
                          {column.name}
                        </span>
                        {column.caption && (
                          <span className="text-[11px] text-muted-foreground">
                            {column.caption}
                          </span>
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </div>

          {sections.map((section) => {
            const rows = differencesOnly
              ? section.rows.filter((row) => differs(row.values))
              : section.rows

            return (
              <div role="rowgroup" key={section.id}>
                <AnimatePresence initial={false}>
                  {rows.length > 0 && (
                    <motion.div
                      key={`${section.id}-title`}
                      role="row"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={reduced ? { duration: 0 } : SPRING_SMOOTH}
                      className="overflow-hidden border-b border-border/70 bg-muted/35"
                    >
                      <div
                        style={{ gridTemplateColumns }}
                        className="grid items-stretch"
                      >
                        <div
                          role="rowheader"
                          className="px-5 py-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:px-7"
                        >
                          {section.title}
                        </div>
                        {visible.map((column) => (
                          <div
                            key={column.id}
                            role="cell"
                            className={cn(
                              "border-l border-border/50",
                              column === own && "bg-brand/[0.06]"
                            )}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {rows.map((row) => {
                    const index = rowIndex++
                    return (
                      <motion.div
                        key={row.id}
                        role="row"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={reduced ? { duration: 0 } : SPRING_SMOOTH}
                        className="overflow-hidden border-b border-border/60 transition-colors hover:bg-muted/20"
                      >
                        <div
                          style={{ gridTemplateColumns }}
                          className="grid items-stretch"
                        >
                          <div
                            role="rowheader"
                            className="flex flex-col justify-center gap-0.5 px-5 py-3.5 sm:px-7"
                          >
                            <span className="text-sm font-medium text-foreground">
                              {row.feature}
                            </span>
                            {row.hint && (
                              <span className="text-xs text-muted-foreground">
                                {row.hint}
                              </span>
                            )}
                          </div>

                          {visible.map((column) => {
                            const isOwn = column === own
                            return (
                              <div
                                key={
                                  isOwn ? "own" : narrow ? "other" : column.id
                                }
                                role="cell"
                                className={cn(
                                  "flex items-center justify-center border-l border-border/60 px-3 py-3.5",
                                  isOwn && "bg-brand/[0.06]"
                                )}
                              >
                                <AnimatePresence mode="popLayout" initial={false}>
                                  <motion.span
                                    key={column.id}
                                    initial={
                                      reduced
                                        ? { opacity: 0 }
                                        : { opacity: 0, scale: 0.85 }
                                    }
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={
                                      reduced
                                        ? { opacity: 0 }
                                        : { opacity: 0, scale: 0.85 }
                                    }
                                    transition={
                                      reduced ? { duration: 0 } : SPRING_SNAPPY
                                    }
                                  >
                                    <Mark
                                      value={row.values[column.id]}
                                      own={isOwn}
                                      index={index}
                                      reduced={reduced}
                                    />
                                  </motion.span>
                                </AnimatePresence>
                              </div>
                            )
                          })}
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </div>
            )
          })}

          <div role="rowgroup" className="bg-muted/20">
            <div
              role="row"
              style={{ gridTemplateColumns }}
              className="grid items-center"
            >
              <div
                role="cell"
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-xs text-muted-foreground sm:px-7"
              >
                <span className="inline-flex items-center gap-1.5">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 22 22"
                    aria-hidden="true"
                    className="text-brand"
                  >
                    <circle cx="11" cy="11" r="10" className="fill-brand/15" />
                    <path
                      d="M6.6 11.3l3 3 5.9-6.4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Included
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 22 22"
                    aria-hidden="true"
                    className="text-muted-foreground"
                  >
                    <circle
                      cx="11"
                      cy="11"
                      r="9.25"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    />
                    <path
                      d="M11 1.75a9.25 9.25 0 0 1 0 18.5z"
                      fill="currentColor"
                    />
                  </svg>
                  Partial
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Minus
                    className="size-3.5 text-muted-foreground/55"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  Not included
                </span>
              </div>

              {visible.map((column) => {
                const isOwn = column === own
                return (
                  <div
                    key={column.id}
                    role="cell"
                    className={cn(
                      "flex h-full items-center justify-center border-l border-border/60 px-3 py-4",
                      isOwn && "bg-brand/[0.06]"
                    )}
                  >
                    {isOwn &&
                      cta &&
                      (cta.href && !cta.onClick ? (
                        <a
                          href={cta.href}
                          className="inline-flex h-8 items-center justify-center rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                        >
                          {cta.label}
                        </a>
                      ) : (
                        <motion.button
                          type="button"
                          layout={!reduced}
                          whileTap={reduced ? undefined : { scale: 0.97 }}
                          transition={reduced ? { duration: 0 } : SPRING_MORPH}
                          onClick={() => {
                            cta.onClick?.()
                            if (cta.doneLabel) setCtaDone((prev) => !prev)
                          }}
                          className={cn(
                            "inline-flex h-8 cursor-pointer items-center justify-center overflow-hidden rounded-full px-4 text-xs font-medium shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                            ctaDone
                              ? "border border-brand/40 bg-brand/15 text-brand"
                              : "bg-primary text-primary-foreground hover:opacity-90"
                          )}
                        >
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={ctaDone ? "done" : "idle"}
                              layout={reduced ? false : "position"}
                              initial={
                                reduced
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: 6, filter: "blur(2px)" }
                              }
                              animate={{
                                opacity: 1,
                                y: 0,
                                filter: "blur(0px)",
                              }}
                              exit={
                                reduced
                                  ? { opacity: 0 }
                                  : { opacity: 0, y: -6, filter: "blur(2px)" }
                              }
                              transition={{
                                duration: reduced ? 0 : 0.2,
                                ease: EASE_STANDARD,
                              }}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              {ctaDone ? (
                                <>
                                  <Check
                                    className="size-3.5"
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                  {cta.doneLabel}
                                </>
                              ) : (
                                cta.label
                              )}
                            </motion.span>
                          </AnimatePresence>
                        </motion.button>
                      ))}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {differencesOnly
          ? "Showing only rows that differ"
          : "Showing all rows"}
      </p>
    </section>
  )
}

export default ComparisonTable
