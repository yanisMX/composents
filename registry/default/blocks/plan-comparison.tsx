"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  animate,
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react"
import { Check, Minus } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"

export type PlanComparisonBilling = "monthly" | "yearly"

export interface PlanComparisonPlan {
  id: string
  name: string
  tagline: string
  monthlyPrice: number
  yearlyPrice: number
  badge?: string
  periodLabel?: string
}

export interface PlanComparisonFeature {
  label: string
  values: Record<string, string>
  /** When true, hidden if "Show differences only" is enabled. Auto-detected if omitted. */
  shared?: boolean
}

export interface PlanComparisonProps {
  title?: string
  description?: string
  plans?: PlanComparisonPlan[]
  features?: PlanComparisonFeature[]
  currency?: string
  defaultBilling?: PlanComparisonBilling
  defaultSelectedPlan?: string | null
  yearlySavingsNote?: string
  monthlyNote?: string
  footnote?: string
  onSelectPlan?: (planId: string | null, billing: PlanComparisonBilling) => void
  className?: string
}

const DEFAULT_PLANS: PlanComparisonPlan[] = [
  {
    id: "team",
    name: "Team",
    tagline: "For smaller teams",
    monthlyPrice: 13,
    yearlyPrice: 10,
    periodLabel: "per seat / month",
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "For work across teams",
    monthlyPrice: 27,
    yearlyPrice: 22,
    badge: "Popular",
    periodLabel: "per seat / month",
  },
]

const DEFAULT_FEATURES: PlanComparisonFeature[] = [
  {
    label: "Active projects",
    values: { team: "Unlimited", studio: "Unlimited" },
    shared: true,
  },
  {
    label: "Shared workspaces",
    values: { team: "1 workspace", studio: "Unlimited" },
  },
  {
    label: "Guest reviewers",
    values: { team: "5 per project", studio: "Unlimited" },
  },
  {
    label: "Version history",
    values: { team: "30 days", studio: "Unlimited" },
  },
  {
    label: "Approval flows",
    values: { team: "Not included", studio: "Included" },
  },
  {
    label: "Custom roles",
    values: { team: "Not included", studio: "Included" },
  },
  {
    label: "Source exports",
    values: { team: "Included", studio: "Included" },
    shared: true,
  },
  {
    label: "Support",
    values: { team: "Email", studio: "Priority email" },
  },
]

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const SPRING_SMOOTH: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 32,
  mass: 0.9,
}
const SPRING_RESPONSIVE: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 34,
  mass: 0.75,
}

function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion() ?? false
  const [displayValue, setDisplayValue] = React.useState(value)
  const previousValue = React.useRef(value)

  React.useEffect(() => {
    if (reduce) {
      previousValue.current = value
      return
    }
    const controls = animate(previousValue.current, value, {
      duration: 0.24,
      ease: EASE_ENTER,
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    })
    previousValue.current = value
    return () => controls.stop()
  }, [reduce, value])

  return <span className="tabular-nums">{reduce ? value : displayValue}</span>
}

function FeatureCellValue({ text }: { text: string }) {
  if (text === "Included") {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
        <Check className="size-4 text-brand" strokeWidth={2} aria-hidden="true" />
        Included
      </span>
    )
  }
  if (text === "Not included") {
    return (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground/75">
        <Minus className="size-3.5" aria-hidden="true" />
        Not included
      </span>
    )
  }
  return <span className="font-medium text-foreground">{text}</span>
}

export function PlanComparison({
  title = "Room for the way you work",
  description = "Only the details that change between plans. Switch billing to see what you would pay.",
  plans = DEFAULT_PLANS,
  features = DEFAULT_FEATURES,
  currency = "$",
  defaultBilling = "monthly",
  defaultSelectedPlan = null,
  yearlySavingsNote = "Billed yearly, save up to 23%",
  monthlyNote = "Billed month to month",
  footnote = "Prices per seat. Yearly plans are billed annually.",
  onSelectPlan,
  className,
}: PlanComparisonProps = {}) {
  const id = React.useId()
  const reduce = useReducedMotion() ?? false
  const [billing, setBilling] =
    React.useState<PlanComparisonBilling>(defaultBilling)
  const [differencesOnly, setDifferencesOnly] = React.useState(false)
  const [selected, setSelected] = React.useState<string | null>(
    defaultSelectedPlan
  )

  const visibleFeatures = React.useMemo(() => {
    if (!differencesOnly) return features
    return features.filter((feature) => {
      if (typeof feature.shared === "boolean") return !feature.shared
      const vals = plans.map((plan) => feature.values[plan.id] ?? "")
      return new Set(vals).size > 1
    })
  }, [differencesOnly, features, plans])

  function handleSelect(planId: string) {
    const next = selected === planId ? null : planId
    setSelected(next)
    onSelectPlan?.(next, billing)
  }

  const selectedPlanObj = plans.find((plan) => plan.id === selected)

  return (
    <section
      data-slot="plan-comparison"
      aria-labelledby={`${id}-title`}
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex flex-col justify-between gap-5 border-b border-border px-5 py-6 sm:flex-row sm:items-end sm:px-7">
        <div className="max-w-lg space-y-1.5">
          <h2
            id={`${id}-title`}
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

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <div
            role="group"
            aria-label="Billing period"
            className="inline-flex items-center rounded-full border border-border bg-muted/60 p-1"
          >
            {(["monthly", "yearly"] as const).map((period) => {
              const active = billing === period
              return (
                <button
                  key={period}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBilling(period)}
                  className={cn(
                    "relative cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={`${id}-billing-pill`}
                      transition={reduce ? { duration: 0 } : SPRING_RESPONSIVE}
                      className="absolute inset-0 rounded-full bg-background shadow-xs"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {period === "monthly" ? "Monthly" : "Yearly"}
                    {period === "yearly" && (
                      <Badge
                        variant="brand"
                        className="h-4 px-1.5 text-[10px] leading-none"
                      >
                        -23%
                      </Badge>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          <small className="text-xs text-muted-foreground">
            {billing === "yearly" ? yearlySavingsNote : monthlyNote}
          </small>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3.5 sm:px-7">
        <div className="flex items-baseline gap-2.5">
          <h3 className="text-sm font-semibold text-foreground">
            Compare plans
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            <AnimatedNumber value={visibleFeatures.length} /> of{" "}
            {features.length} features
          </span>
        </div>

        <label
          htmlFor={`${id}-diff`}
          className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground select-none"
        >
          <span>Show differences only</span>
          <Switch
            id={`${id}-diff`}
            checked={differencesOnly}
            onCheckedChange={setDifferencesOnly}
          />
        </label>
      </div>

      <div
        role="table"
        aria-label={`${plans.map((p) => p.name).join(" and ")} plan comparison`}
        className="w-full"
      >
        <div
          role="row"
          className="grid grid-cols-1 border-b border-border md:grid-cols-[minmax(11rem,1.15fr)_repeat(var(--plan-cols),minmax(0,1fr))]"
          style={
            { "--plan-cols": plans.length } as React.CSSProperties
          }
        >
          <div
            role="columnheader"
            className="hidden items-end px-7 py-5 text-xs font-semibold tracking-wide text-muted-foreground uppercase md:flex"
          >
            What changes
          </div>

          {plans.map((plan) => {
            const isSelected = selected === plan.id
            const price =
              billing === "monthly" ? plan.monthlyPrice : plan.yearlyPrice

            return (
              <div
                key={plan.id}
                role="columnheader"
                aria-label={`${plan.name} plan`}
                className={cn(
                  "relative flex flex-col justify-between gap-4 border-b border-border px-5 py-5 transition-colors last:border-b-0 md:border-b-0 md:border-l md:px-6",
                  isSelected && "bg-brand/[0.06]"
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
                      {plan.name}
                    </h3>
                    {plan.badge && (
                      <Badge variant={isSelected ? "brand" : "secondary"}>
                        {plan.badge}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {plan.tagline}
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span
                    aria-live="polite"
                    aria-atomic="true"
                    className="text-3xl font-bold tracking-tight text-foreground"
                  >
                    {currency}
                    <AnimatedNumber value={price} />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {plan.periodLabel ?? "per seat / month"}
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={isSelected ? "glow" : "outline"}
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(plan.id)}
                  className="w-full"
                >
                  {isSelected ? (
                    <>
                      <Check className="size-3.5" aria-hidden="true" />
                      Selected
                    </>
                  ) : (
                    `Select ${plan.name}`
                  )}
                </Button>

                {isSelected && (
                  <motion.span
                    layoutId={`${id}-selected-rail`}
                    transition={reduce ? { duration: 0 } : SPRING_RESPONSIVE}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-brand"
                  />
                )}
              </div>
            )
          })}
        </div>

        <div role="rowgroup">
          <AnimatePresence initial={false}>
            {visibleFeatures.map((feature) => (
              <motion.div
                key={feature.label}
                role="row"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={
                  reduce
                    ? undefined
                    : {
                        height: 0,
                        opacity: 0,
                        transition: {
                          height: SPRING_SMOOTH,
                          opacity: { duration: 0.14 },
                        },
                      }
                }
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        height: SPRING_SMOOTH,
                        opacity: { duration: 0.2, ease: EASE_ENTER, delay: 0.04 },
                      }
                }
                className="overflow-hidden border-b border-border/70 last:border-b-0"
              >
                <div
                  className="grid grid-cols-1 items-center md:grid-cols-[minmax(11rem,1.15fr)_repeat(var(--plan-cols),minmax(0,1fr))]"
                  style={
                    { "--plan-cols": plans.length } as React.CSSProperties
                  }
                >
                  <div
                    role="rowheader"
                    className="px-5 pt-3.5 pb-1.5 text-sm font-medium text-foreground md:px-7 md:py-3.5"
                  >
                    {feature.label}
                  </div>

                  {plans.map((plan) => {
                    const isSelected = selected === plan.id
                    return (
                      <div
                        key={plan.id}
                        role="cell"
                        className={cn(
                          "flex items-center justify-between gap-3 px-5 py-2 text-sm transition-colors md:border-l md:border-border/70 md:px-6 md:py-3.5",
                          isSelected && "bg-brand/[0.06]"
                        )}
                      >
                        <span className="text-xs text-muted-foreground md:hidden">
                          {plan.name}
                        </span>
                        <FeatureCellValue
                          text={feature.values[plan.id] ?? "Not included"}
                        />
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border bg-muted/20 px-5 py-3.5 text-xs text-muted-foreground sm:px-7">
        <span>{footnote}</span>
        <p className="sr-only" role="status" aria-live="polite">
          {selectedPlanObj ? `${selectedPlanObj.name} selected` : ""}
        </p>
      </div>
    </section>
  )
}

export default PlanComparison
