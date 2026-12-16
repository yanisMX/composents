"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  type Transition,
} from "motion/react"
import { ArrowRight, Check, X } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export type CtaVariant = "centered" | "split" | "banner"

export interface CtaAction {
  label: string
  /** Renders an anchor link. */
  href?: string
  onClick?: () => void
  /** With no href or onClick, the button toggles in place to this label. */
  confirmedLabel?: string
}

export interface CtaFace {
  name: string
  initials: string
  imageUrl?: string
}

export interface CtaSetupConfig {
  workspace: string
  steps: string[]
  teammates?: CtaFace[]
}

export interface CtaSectionProps {
  /** `centered` is a closing section, `split` sits beside an animated setup visual, `banner` is one compact dismissible row. */
  variant?: CtaVariant
  title?: string
  description?: string
  primaryAction?: CtaAction
  /** Not shown in the banner variant. Pass null to hide it. */
  secondaryAction?: CtaAction | null
  /** Small print under the actions in the centered variant, such as "No credit card required". */
  note?: string
  /** Avatars beside the note in the centered variant. Pass an empty array to hide them. */
  faces?: CtaFace[]
  /** Short benefit lines in the split variant. */
  points?: string[]
  /** Customizes the default split-variant setup card. */
  setup?: CtaSetupConfig
  /** Replaces the split variant's default setup card. */
  visual?: React.ReactNode
  /** Banner only: shows a dismiss button and calls this after exit animation finishes. */
  onDismiss?: () => void
  className?: string
}

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1]
const SPRING_SMOOTH: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 32,
  mass: 0.9,
}

const DEFAULT_COPY: Record<
  CtaVariant,
  {
    title: string
    description: string
    primary: CtaAction
    secondary?: CtaAction
    note?: string
    points?: string[]
  }
> = {
  centered: {
    title: "Start building in minutes",
    description:
      "Set up a workspace, invite your team, and ship the first project this week. Free for 14 days.",
    primary: { label: "Start free trial", confirmedLabel: "Trial started" },
    secondary: { label: "Talk to sales", confirmedLabel: "We'll email you" },
    note: "No credit card required",
  },
  split: {
    title: "Your team, set up before lunch",
    description:
      "Import your projects, bring everyone in, and keep working the way you already do.",
    primary: {
      label: "Create a workspace",
      confirmedLabel: "Workspace created",
    },
    secondary: { label: "Book a demo", confirmedLabel: "Demo requested" },
    points: [
      "Import from any tracker in one step",
      "Single sign-on and audit logs included",
      "Cancel anytime from settings",
    ],
  },
  banner: {
    title: "Workflows are here",
    description: "Automate handoffs between teams with no code.",
    primary: { label: "See how it works", confirmedLabel: "Opened" },
  },
}

const DEFAULT_FACES: CtaFace[] = [
  { name: "Sofia Ramirez", initials: "SR" },
  { name: "Nathan Cole", initials: "NC" },
  { name: "Chloe Nguyen", initials: "CN" },
  { name: "Tyler Hayes", initials: "TH" },
]

const DEFAULT_SETUP: CtaSetupConfig = {
  workspace: "Northwind",
  steps: ["Create workspace", "Import 214 issues", "Invite 4 teammates"],
  teammates: [
    { name: "Emma Collins", initials: "EC" },
    { name: "Marcus Johnson", initials: "MJ" },
    { name: "Jasmine Brooks", initials: "JB" },
    { name: "Daniel Kim", initials: "DK" },
  ],
}

function ActionButton({
  action,
  kind,
  size = "lg",
  arrow,
}: {
  action: CtaAction
  kind: "primary" | "secondary"
  size?: "sm" | "default" | "lg"
  arrow?: boolean
}) {
  const [confirmed, setConfirmed] = React.useState(false)
  const variant = kind === "primary" ? "glow" : "outline"

  if (action.href) {
    return (
      <Button variant={variant} size={size} asChild>
        <a href={action.href} className="group">
          {action.label}
          {arrow && (
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </a>
      </Button>
    )
  }

  const simulated = !action.onClick
  return (
    <Button
      type="button"
      variant={confirmed && kind === "primary" ? "secondary" : variant}
      size={size}
      aria-live={simulated ? "polite" : undefined}
      onClick={() => {
        if (action.onClick) action.onClick()
        else setConfirmed((prev) => !prev)
      }}
      className="group"
    >
      {confirmed ? (
        <>
          <Check
            className="size-4 text-brand"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          {action.confirmedLabel ?? action.label}
        </>
      ) : (
        <>
          {action.label}
          {arrow && (
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </>
      )}
    </Button>
  )
}

function SetupVisual({
  setup,
  reduced,
}: {
  setup: CtaSetupConfig
  reduced: boolean
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.45 })
  const total = setup.steps.length
  const [step, setStep] = React.useState(0)
  const shown = reduced ? total : step

  React.useEffect(() => {
    if (!inView || reduced) return
    const timers = setup.steps.map((_, index) =>
      window.setTimeout(() => setStep(index + 1), 480 + index * 600)
    )
    return () => timers.forEach(window.clearTimeout)
  }, [inView, reduced, setup.steps])

  const teammates = setup.teammates ?? DEFAULT_SETUP.teammates ?? []
  const isReady = shown >= total

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="w-full rounded-2xl border border-border bg-background p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand/15 text-sm font-bold text-brand">
            {setup.workspace.charAt(0)}
          </span>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            {setup.workspace}
          </span>
        </div>
        <Badge variant={isReady ? "brand" : "secondary"}>
          {isReady ? "Ready" : "Setting up"}
        </Badge>
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full origin-left rounded-full bg-brand transition-transform duration-500 ease-out"
          style={{ transform: `scaleX(${total > 0 ? shown / total : 1})` }}
        />
      </div>

      <ol className="mt-4 space-y-2.5">
        {setup.steps.map((label, index) => {
          const done = index < shown
          const active = index === shown
          return (
            <li
              key={label}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-xs transition-colors",
                done
                  ? "border-brand/25 bg-brand/[0.05] text-foreground"
                  : active
                    ? "border-border bg-muted/40 text-foreground"
                    : "border-border/60 bg-card text-muted-foreground"
              )}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "inline-flex size-5 items-center justify-center rounded-full border transition-colors",
                    done
                      ? "border-brand bg-brand/15 text-brand"
                      : "border-border bg-background text-transparent"
                  )}
                >
                  <Check className="size-3" strokeWidth={2.75} />
                </span>
                <span className="font-medium">{label}</span>
              </span>

              {index === total - 1 && teammates.length > 0 && (
                <AvatarGroup className="-space-x-2">
                  {teammates.slice(0, 4).map((person) => (
                    <Avatar
                      key={person.name}
                      size="sm"
                      className={cn(
                        "size-6 text-[10px] transition-opacity duration-300",
                        done ? "opacity-100" : "opacity-40"
                      )}
                    >
                      {person.imageUrl && (
                        <AvatarImage src={person.imageUrl} alt={person.name} />
                      )}
                      <AvatarFallback>{person.initials}</AvatarFallback>
                    </Avatar>
                  ))}
                </AvatarGroup>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export const CtaSection = React.forwardRef<HTMLElement, CtaSectionProps>(
  function CtaSection(
    {
      variant = "centered",
      title,
      description,
      primaryAction,
      secondaryAction,
      note,
      faces = DEFAULT_FACES,
      points,
      setup = DEFAULT_SETUP,
      visual,
      onDismiss,
      className,
    },
    ref
  ) {
    const id = React.useId()
    const reduced = Boolean(useReducedMotion())
    const [open, setOpen] = React.useState(true)

    const copy = DEFAULT_COPY[variant]
    const heading = title ?? copy.title
    const text = description ?? copy.description
    const primary = primaryAction ?? copy.primary
    const secondary =
      secondaryAction === null
        ? null
        : (secondaryAction ?? copy.secondary)

    if (variant === "banner") {
      return (
        <section
          ref={ref}
          data-slot="cta-section"
          data-variant="banner"
          aria-labelledby={`${id}-title`}
          className={cn("w-full", className)}
        >
          <AnimatePresence initial={false} onExitComplete={onDismiss}>
            {open && (
              <motion.div
                key="banner"
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0.1 } }
                    : {
                        opacity: 0,
                        height: 0,
                        transition: {
                          height: SPRING_SMOOTH,
                          opacity: { duration: 0.14, ease: EASE_STANDARD },
                        },
                      }
                }
                className="overflow-hidden"
              >
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand/30 bg-card px-5 py-4 shadow-xs sm:flex-row sm:items-center sm:px-6">
                  <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm">
                    <strong
                      id={`${id}-title`}
                      className="font-semibold text-foreground"
                    >
                      {heading}
                    </strong>
                    <span className="text-muted-foreground">{text}</span>
                  </p>

                  <div className="flex shrink-0 items-center gap-2">
                    <ActionButton
                      action={primary}
                      kind="primary"
                      size="sm"
                      arrow
                    />
                    {onDismiss !== undefined && (
                      <button
                        type="button"
                        aria-label="Dismiss"
                        onClick={() => setOpen(false)}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )
    }

    if (variant === "split") {
      const list = points ?? DEFAULT_COPY.split.points ?? []

      return (
        <section
          ref={ref}
          data-slot="cta-section"
          data-variant="split"
          aria-labelledby={`${id}-title`}
          className={cn(
            "relative w-full overflow-hidden rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-xs sm:p-10",
            className
          )}
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.95fr)] lg:gap-12">
            <div className="space-y-5">
              <div className="space-y-2.5">
                <h2
                  id={`${id}-title`}
                  className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
                >
                  {heading}
                </h2>
                <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {text}
                </p>
              </div>

              {list.length > 0 && (
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {list.map((point) => (
                    <li key={point} className="flex items-center gap-2.5">
                      <Check
                        className="size-4 shrink-0 text-brand"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <ActionButton
                  action={primary}
                  kind="primary"
                  size="default"
                  arrow
                />
                {secondary && (
                  <ActionButton
                    action={secondary}
                    kind="secondary"
                    size="default"
                  />
                )}
              </div>
            </div>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.36, ease: EASE_ENTER }}
            >
              {visual ?? <SetupVisual setup={setup} reduced={reduced} />}
            </motion.div>
          </div>
        </section>
      )
    }

    const smallNote = note ?? DEFAULT_COPY.centered.note

    return (
      <section
        ref={ref}
        data-slot="cta-section"
        data-variant="centered"
        aria-labelledby={`${id}-title`}
        className={cn(
          "relative w-full overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center text-card-foreground shadow-xs sm:px-12 sm:py-18",
          className
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[32rem] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl"
        />

        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
          <h2
            id={`${id}-title`}
            className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl"
          >
            {heading}
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            {text}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <ActionButton action={primary} kind="primary" size="lg" arrow />
            {secondary && (
              <ActionButton action={secondary} kind="secondary" size="lg" />
            )}
          </div>

          {(smallNote || faces.length > 0) && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs text-muted-foreground">
              {faces.length > 0 && (
                <AvatarGroup aria-hidden="true" className="-space-x-2">
                  {faces.slice(0, 4).map((face) => (
                    <Avatar
                      key={face.name}
                      size="sm"
                      className="size-6 text-[10px]"
                    >
                      {face.imageUrl && (
                        <AvatarImage src={face.imageUrl} alt={face.name} />
                      )}
                      <AvatarFallback>{face.initials}</AvatarFallback>
                    </Avatar>
                  ))}
                </AvatarGroup>
              )}
              {smallNote && <span>{smallNote}</span>}
            </div>
          )}
        </div>
      </section>
    )
  }
)

CtaSection.displayName = "CtaSection"

export default CtaSection
