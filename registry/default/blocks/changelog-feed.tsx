"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react"
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Copy,
  Sparkles,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

export type ChangelogKind = "new" | "improved" | "fixed"

export type ChangelogVisualVariant = "masonry" | "cover" | "gallery" | "grid"

export type ChangelogMedia =
  | {
      type: "visual"
      caption: string
      alt: string
      imageUrl?: string
      variant?: ChangelogVisualVariant
    }
  | {
      type: "code"
      file: string
      code: string
    }

export interface ChangelogEntry {
  id: string
  month: string
  date: string
  iso: string
  version: string
  kind: ChangelogKind
  title: string
  summary: string
  details: string[]
  media?: ChangelogMedia
}

export interface ChangelogMonth {
  key: string
  label: string
  short: string
}

export interface ChangelogFeedProps {
  /** Release notes, newest first. Each entry belongs to one of `months` by key. */
  entries?: ChangelogEntry[]
  /** Months shown in the month bar, newest first. */
  months?: ChangelogMonth[]
  title?: string
  /** One line under the title, such as the latest release. */
  subtitle?: string
  /** Closing line at the end of the list. */
  endNote?: string
  /** Entry ids open on first render. Defaults to the newest entry. */
  defaultOpen?: string[]
  /** Optional subscribe callback; receives a validated trimmed email address. */
  onSubscribe?: (email: string) => void | Promise<void>
  /** Max height of the scrollable release feed. Defaults to "34rem". */
  maxHeight?: number | string
  className?: string
}

const KINDS: { id: ChangelogKind; label: string }[] = [
  { id: "new", label: "New" },
  { id: "improved", label: "Improved" },
  { id: "fixed", label: "Fixed" },
]

const KIND_DOT_CLASS: Record<ChangelogKind, string> = {
  new: "bg-brand",
  improved: "bg-brand-secondary",
  fixed: "bg-muted-foreground",
}

const KIND_BADGE_CLASS: Record<ChangelogKind, string> = {
  new: "border-brand/30 bg-brand/15 text-brand",
  improved: "border-brand-secondary/30 bg-brand-secondary/15 text-brand-secondary",
  fixed: "border-border bg-muted text-muted-foreground",
}

const DEFAULT_MONTHS: ChangelogMonth[] = [
  { key: "2026-09", label: "September 2026", short: "Sep" },
  { key: "2026-08", label: "August 2026", short: "Aug" },
  { key: "2026-07", label: "July 2026", short: "Jul" },
  { key: "2026-06", label: "June 2026", short: "Jun" },
]

const WEBHOOK_SNIPPET = `import { verifyWebhook } from "@halden/node"

const event = verifyWebhook(body, headers, secret)

if (event.type === "order.paid") {
  await fulfil(event.data.order) // ord_7Hq2Lx
}`

const DNS_SNIPPET = `Type    Name       Value
CNAME   shop       edge.halden.example
TXT     _halden    verify=hd_4f81c2`

const DEFAULT_ENTRIES: ChangelogEntry[] = [
  {
    id: "masonry",
    month: "2026-09",
    date: "Sep 18",
    iso: "2026-09-18",
    version: "4.12.0",
    kind: "new",
    title: "Masonry gallery layout",
    summary: "Mix portrait and landscape work without cropping a single frame.",
    details: [
      "Choose two to five columns for each breakpoint.",
      "Drag an image and the columns rebalance while you move it.",
      "Captions fall back to the image alt text.",
    ],
    media: {
      type: "visual",
      variant: "masonry",
      alt: "Adaptive masonry gallery grid preview",
      caption: "Adaptive multi-column masonry layout across breakpoints",
    },
  },
  {
    id: "resumable",
    month: "2026-09",
    date: "Sep 18",
    iso: "2026-09-18",
    version: "4.12.0",
    kind: "improved",
    title: "Uploads resume after a dropped connection",
    summary:
      "Large uploads continue from the last finished chunk instead of starting over.",
    details: [
      "Files upload in 8 MB chunks, each retried up to five times.",
      "The upload queue survives a page reload.",
    ],
  },
  {
    id: "currency",
    month: "2026-09",
    date: "Sep 9",
    iso: "2026-09-09",
    version: "4.11.2",
    kind: "fixed",
    title: "Discount codes stay applied after a currency switch",
    summary:
      "Switching from EUR to CHF at checkout no longer clears an applied code.",
    details: [
      "Affected 0.4% of checkouts since 4.11.0.",
      "Totals are now recalculated on the server after every switch.",
    ],
  },
  {
    id: "webhooks",
    month: "2026-09",
    date: "Sep 2",
    iso: "2026-09-02",
    version: "4.11.0",
    kind: "new",
    title: "Order webhooks",
    summary:
      "Receive a signed request when an order is paid, refunded, or shipped.",
    details: [
      "Every request carries a timestamped signature.",
      "Failed deliveries retry with backoff for 72 hours.",
    ],
    media: { type: "code", file: "webhooks.ts", code: WEBHOOK_SNIPPET },
  },
  {
    id: "covers",
    month: "2026-08",
    date: "Aug 26",
    iso: "2026-08-26",
    version: "4.10.0",
    kind: "new",
    title: "Journal posts with full-bleed covers",
    summary:
      "Open a story with one cover frame that runs edge to edge on every screen.",
    details: [
      "Set a focal point so the crop holds on narrow phones.",
      "Covers load a blurred preview first, then the full image.",
    ],
    media: {
      type: "visual",
      variant: "cover",
      alt: "Full-bleed editorial journal cover preview",
      caption: "Edge-to-edge journal cover with focal-point framing",
    },
  },
  {
    id: "avif",
    month: "2026-08",
    date: "Aug 26",
    iso: "2026-08-26",
    version: "4.10.0",
    kind: "improved",
    title: "Product pages load 38% faster on mobile",
    summary:
      "Images now ship as AVIF with responsive sizes for each device.",
    details: [
      "Median largest paint dropped from 2.9 s to 1.8 s.",
      "Older browsers still receive WebP or JPEG.",
    ],
  },
  {
    id: "inventory",
    month: "2026-08",
    date: "Aug 14",
    iso: "2026-08-14",
    version: "4.9.3",
    kind: "fixed",
    title: "Stock no longer goes negative during a sale",
    summary: "Concurrent checkouts now reserve inventory in a single step.",
    details: [
      "Two buyers can no longer purchase the last item at the same moment.",
      "Oversold orders from August 9 to 13 were refunded automatically.",
    ],
  },
  {
    id: "variants",
    month: "2026-07",
    date: "Jul 22",
    iso: "2026-07-22",
    version: "4.8.0",
    kind: "new",
    title: "Variants with their own galleries",
    summary:
      "Each colour or size can show its own gallery on the product page.",
    details: [
      "The page switches media when a buyer picks a variant.",
      "Variants without custom media fall back to the product gallery.",
    ],
    media: {
      type: "visual",
      variant: "gallery",
      alt: "Product variant gallery switcher preview",
      caption: "Per-variant media set with instant swatch switching",
    },
  },
  {
    id: "domains",
    month: "2026-07",
    date: "Jul 3",
    iso: "2026-07-03",
    version: "4.7.0",
    kind: "improved",
    title: "Custom domains verify in under a minute",
    summary:
      "Add two DNS records and edge verification checks them every few seconds.",
    details: [
      "Certificates are issued as soon as the records resolve.",
      "Verification used to take up to an hour.",
    ],
    media: { type: "code", file: "DNS records", code: DNS_SNIPPET },
  },
  {
    id: "search",
    month: "2026-06",
    date: "Jun 3",
    iso: "2026-06-03",
    version: "4.5.0",
    kind: "improved",
    title: "Media search understands subject and colour",
    summary: "Type what is in the picture and the library finds it.",
    details: [
      "Search works across 40,000 images in under 200 ms.",
      "Results group near-duplicates so each shot appears once.",
    ],
    media: {
      type: "visual",
      variant: "grid",
      alt: "Semantic media library search preview",
      caption: "Visual search index matching subject and colour palette",
    },
  },
]

const EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1]
const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const SPRING_SMOOTH: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 32,
  mass: 0.9,
}
const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.7,
}
const SPRING_MORPH: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
}
const INSTANT: Transition = { duration: 0 }

const rollVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${direction * 55}%`,
    filter: "blur(2px)",
  }),
  center: { opacity: 1, y: "0%", filter: "blur(0px)" },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${direction * -55}%`,
    filter: "blur(2px)",
  }),
}

const riseVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: direction * 12,
    filter: "blur(4px)",
  }),
  center: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: (direction: number) => ({
    opacity: 0,
    y: direction * -12,
    filter: "blur(4px)",
    transition: { duration: 0.14, ease: EASE_STANDARD },
  }),
}

function RollingNumber({
  value,
  reduce,
}: {
  value: number
  reduce: boolean
}) {
  const [state, setState] = React.useState({ value, direction: 1 })
  if (state.value !== value) {
    setState({ value, direction: value > state.value ? 1 : -1 })
  }

  return (
    <span className="relative inline-flex h-[1.2em] overflow-hidden align-baseline tabular-nums">
      <AnimatePresence mode="popLayout" initial={false} custom={state.direction}>
        <motion.span
          key={value}
          custom={state.direction}
          variants={rollVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={reduce ? INSTANT : SPRING_SNAPPY}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
type SubscribeState = "idle" | "editing" | "done"

function SubscribeControl({
  reduce,
  onSubscribe,
}: {
  reduce: boolean
  onSubscribe?: (email: string) => void | Promise<void>
}) {
  const inputId = React.useId()
  const [state, setState] = React.useState<SubscribeState>("idle")
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const idleRef = React.useRef<HTMLButtonElement>(null)
  const undoRef = React.useRef<HTMLButtonElement>(null)
  const focusNext = React.useRef(false)
  const [shakeScope, animate] = useAnimate<HTMLDivElement>()

  React.useEffect(() => {
    if (!focusNext.current) return
    focusNext.current = false
    const target =
      state === "editing"
        ? inputRef.current
        : state === "done"
          ? undoRef.current
          : idleRef.current
    target?.focus({ preventScroll: true })
  }, [state])

  function go(next: SubscribeState, focus = true) {
    focusNext.current = focus
    setState(next)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = email.trim()
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError(true)
      if (!reduce && shakeScope.current) {
        animate(
          shakeScope.current,
          { x: [0, -6, 5, -3, 2, 0] },
          { duration: 0.34, ease: EASE_STANDARD }
        )
      }
      inputRef.current?.focus()
      return
    }
    setError(false)
    try {
      await onSubscribe?.(trimmed)
      go("done")
    } catch {
      setError(true)
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      setError(false)
      go("idle")
    }
  }

  function onBlur(event: React.FocusEvent<HTMLFormElement>) {
    if (!event.currentTarget.contains(event.relatedTarget) && !email.trim()) {
      setError(false)
      go("idle", false)
    }
  }

  function undo() {
    setEmail("")
    go("idle")
  }

  const swapTransition: Transition = reduce
    ? INSTANT
    : {
        opacity: { duration: 0.16, delay: 0.04 },
        filter: { duration: 0.16, delay: 0.04 },
        scale: { ...SPRING_MORPH, delay: 0.02 },
      }
  const leaveState = {
    opacity: 0,
    scale: 0.96,
    filter: "blur(2px)",
    transition: { duration: 0.1 },
  }
  const note = error
    ? "Enter a valid email address"
    : state === "done"
      ? "Subscribed to release notes."
      : ""

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div ref={shakeScope}>
        <motion.div
          layout={!reduce}
          transition={reduce ? INSTANT : SPRING_MORPH}
          className={cn(
            "inline-flex h-9 items-center overflow-hidden rounded-full border bg-background shadow-xs transition-colors",
            error
              ? "border-destructive ring-2 ring-destructive/20"
              : state === "done"
                ? "border-brand/40 bg-brand/10"
                : "border-border"
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {state === "idle" && (
              <motion.button
                key="idle"
                ref={idleRef}
                type="button"
                onClick={() => go("editing")}
                initial={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={leaveState}
                transition={swapTransition}
                className="inline-flex h-full cursor-pointer items-center gap-1.5 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                <Bell className="size-3.5 text-brand" aria-hidden="true" />
                Subscribe
              </motion.button>
            )}

            {state === "editing" && (
              <motion.form
                key="form"
                noValidate
                onSubmit={submit}
                onKeyDown={onKeyDown}
                onBlur={onBlur}
                initial={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={leaveState}
                transition={swapTransition}
                className="flex h-full items-center gap-1 pr-1 pl-3"
              >
                <label className="sr-only" htmlFor={inputId}>
                  Email address
                </label>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  aria-invalid={error || undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError(false)
                  }}
                  className="w-40 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground sm:w-44"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to release notes"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </motion.form>
            )}

            {state === "done" && (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={leaveState}
                transition={swapTransition}
                className="flex h-full items-center gap-2 pr-1.5 pl-3 text-xs font-medium text-foreground"
              >
                <svg
                  className="size-3.5 text-brand"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M4 12.5l5 5L20 6.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={
                      reduce
                        ? INSTANT
                        : { duration: 0.32, ease: EASE_STANDARD, delay: 0.1 }
                    }
                  />
                </svg>
                <span>Subscribed</span>
                <button
                  ref={undoRef}
                  type="button"
                  onClick={undo}
                  aria-label={`Undo subscription for ${email.trim()}`}
                  className="cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  Undo
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className={cn(
          "min-h-4 text-[11px]",
          error ? "text-destructive" : "text-muted-foreground"
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {note && (
            <motion.span
              key={note}
              initial={{ opacity: 0, y: -4, filter: "blur(2px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={
                reduce ? INSTANT : { duration: 0.18, ease: EASE_ENTER }
              }
              className="inline-block"
            >
              {note}
            </motion.span>
          )}
        </AnimatePresence>
      </p>
    </div>
  )
}

function SemanticVisualArtwork({
  variant = "masonry",
}: {
  variant?: ChangelogVisualVariant
}) {
  if (variant === "cover") {
    return (
      <div className="relative flex h-44 w-full items-end overflow-hidden bg-gradient-to-br from-brand/20 via-background to-brand-secondary/20 p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 size-44 rounded-full bg-brand/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/3 h-28 w-44 rounded-full bg-brand-secondary/20 blur-2xl"
        />
        <div className="relative z-10 w-full max-w-xs space-y-2 rounded-xl border border-border/70 bg-card/85 p-3.5 shadow-xs backdrop-blur-sm">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand">
            <Sparkles className="size-3" aria-hidden="true" />
            Focal point 50% / 38%
          </div>
          <div className="h-2 w-4/5 rounded-full bg-foreground/80" />
          <div className="h-2 w-3/5 rounded-full bg-muted-foreground/30" />
        </div>
      </div>
    )
  }

  if (variant === "gallery") {
    return (
      <div className="grid h-44 w-full grid-cols-[1.2fr_1fr] gap-3 bg-muted/40 p-4">
        <div className="flex flex-col justify-between rounded-xl border border-border bg-gradient-to-br from-brand/15 to-card p-3.5">
          <span className="size-6 rounded-full bg-brand/25 ring-2 ring-brand/40" />
          <div className="space-y-1.5">
            <div className="h-2 w-24 rounded-full bg-foreground/75" />
            <div className="h-1.5 w-16 rounded-full bg-muted-foreground/35" />
          </div>
        </div>
        <div className="grid grid-rows-2 gap-3">
          <div className="rounded-xl border border-border bg-gradient-to-br from-brand-secondary/15 to-card p-3">
            <span className="block size-4 rounded-full bg-brand-secondary/40" />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3">
            <span className="text-[11px] font-medium text-muted-foreground">
              3 variants
            </span>
            <div className="flex items-center gap-1">
              <span className="size-2.5 rounded-full bg-brand" />
              <span className="size-2.5 rounded-full bg-brand-secondary" />
              <span className="size-2.5 rounded-full bg-muted-foreground/40" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (variant === "grid") {
    return (
      <div className="flex h-44 w-full flex-col justify-between bg-muted/40 p-4">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
          <span className="size-2 rounded-full bg-brand" />
          <span>&ldquo;sea at dusk&rdquo;</span>
          <span className="ml-auto text-[11px] tabular-nums">142 ms</span>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          <div className="h-20 rounded-lg border border-brand/40 bg-brand/15" />
          <div className="h-20 rounded-lg border border-border bg-brand-secondary/15" />
          <div className="h-20 rounded-lg border border-border bg-card" />
          <div className="h-20 rounded-lg border border-border bg-muted" />
        </div>
      </div>
    )
  }

  // default "masonry"
  return (
    <div className="grid h-44 w-full grid-cols-3 gap-2.5 bg-muted/40 p-4">
      <div className="flex flex-col gap-2.5">
        <div className="flex-[1.3] rounded-lg border border-brand/30 bg-gradient-to-br from-brand/20 to-card" />
        <div className="flex-1 rounded-lg border border-border bg-card" />
      </div>
      <div className="flex flex-col gap-2.5">
        <div className="flex-1 rounded-lg border border-border bg-card" />
        <div className="flex-[1.3] rounded-lg border border-brand-secondary/30 bg-gradient-to-br from-brand-secondary/20 to-card" />
      </div>
      <div className="flex flex-col gap-2.5">
        <div className="flex-[1.1] rounded-lg border border-border bg-muted" />
        <div className="flex-[1.2] rounded-lg border border-border bg-card" />
      </div>
    </div>
  )
}

function EntryMedia({ media }: { media: ChangelogMedia }) {
  const [copied, setCopied] = React.useState(false)
  const [imgFailed, setImgFailed] = React.useState(false)

  if (media.type === "visual") {
    return (
      <figure className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-hidden border-b border-border">
          {media.imageUrl && !imgFailed ? (
            <img
              src={media.imageUrl}
              alt={media.alt}
              onError={() => setImgFailed(true)}
              className="h-44 w-full object-cover"
            />
          ) : (
            <div role="img" aria-label={media.alt}>
              <SemanticVisualArtwork variant={media.variant} />
            </div>
          )}
        </div>
        <figcaption className="px-3.5 py-2 text-xs text-muted-foreground">
          {media.caption}
        </figcaption>
      </figure>
    )
  }

  async function handleCopy() {
    if (media.type !== "code") return
    try {
      await navigator.clipboard.writeText(media.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-border bg-muted/50">
      <div className="flex items-center justify-between border-b border-border bg-card/80 px-3.5 py-2">
        <span className="font-mono text-xs text-muted-foreground">
          {media.file}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : `Copy ${media.file}`}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-brand" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-foreground">
        <code>{media.code}</code>
      </pre>
    </div>
  )
}

function EntryRow({
  entry,
  open,
  onToggle,
  reduce,
}: {
  entry: ChangelogEntry
  open: boolean
  onToggle: () => void
  reduce: boolean
}) {
  const panelId = React.useId()
  const kindInfo = KINDS.find((item) => item.id === entry.kind) ?? KINDS[0]!
  const layoutTransition: Transition = reduce ? INSTANT : SPRING_SMOOTH

  return (
    <motion.li
      layout="position"
      initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(2px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      exit={
        reduce
          ? { opacity: 0, transition: { duration: 0.08 } }
          : {
              opacity: 0,
              scale: 0.98,
              filter: "blur(2px)",
              transition: { duration: 0.14, ease: EASE_STANDARD },
            }
      }
      transition={
        reduce
          ? { duration: 0, opacity: { duration: 0.1 } }
          : {
              opacity: { duration: 0.18 },
              filter: { duration: 0.18 },
              layout: layoutTransition,
            }
      }
      className={cn(
        "border-b border-border/70 last:border-b-0 transition-colors",
        open ? "bg-muted/25" : "hover:bg-muted/20"
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 px-5 py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset sm:grid-cols-[6.5rem_1fr_auto] sm:px-6"
      >
        <span className="flex items-center gap-2 text-xs text-muted-foreground sm:flex-col sm:items-start sm:gap-1 sm:pt-0.5">
          <time dateTime={entry.iso} className="font-medium text-foreground/80">
            {entry.date}
          </time>
          <span className="font-mono text-[11px] text-muted-foreground">
            v{entry.version}
          </span>
        </span>

        <span className="col-start-1 flex flex-col gap-1 sm:col-start-2">
          <span className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn("h-5 px-2 text-[11px]", KIND_BADGE_CLASS[entry.kind])}
            >
              <span
                aria-hidden="true"
                className={cn("size-1.5 rounded-full", KIND_DOT_CLASS[entry.kind])}
              />
              {kindInfo.label}
            </Badge>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              {entry.title}
            </span>
          </span>
          <span className="text-sm leading-relaxed text-muted-foreground">
            {entry.summary}
          </span>
        </span>

        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? INSTANT : SPRING_SNAPPY}
          className="col-start-2 row-start-1 mt-0.5 inline-flex size-7 items-center justify-center rounded-full text-muted-foreground sm:col-start-3"
        >
          <ChevronDown className="size-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={panelId}
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0, transition: reduce ? INSTANT : SPRING_SMOOTH }}
            transition={reduce ? INSTANT : SPRING_SMOOTH}
            className="overflow-hidden"
          >
            <motion.div
              initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={
                reduce
                  ? { duration: 0, opacity: { duration: 0.1 } }
                  : {
                      y: { ...SPRING_SMOOTH, delay: 0.05 },
                      opacity: { duration: 0.18, delay: 0.05 },
                      filter: { duration: 0.18, delay: 0.05 },
                    }
              }
              className="px-5 pt-0.5 pb-5 sm:pr-14 sm:pl-[8.5rem]"
            >
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {entry.details.map((detail) => (
                  <li key={detail} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-brand/60"
                    />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
              {entry.media && <EntryMedia media={entry.media} />}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

export function ChangelogFeed({
  entries = DEFAULT_ENTRIES,
  months = DEFAULT_MONTHS,
  title = "Changelog",
  subtitle = "Release 4.12 shipped on September 18, 2026",
  endNote = "That is everything since version 4.5 in June.",
  defaultOpen,
  onSubscribe,
  maxHeight = "34rem",
  className,
}: ChangelogFeedProps = {}) {
  const uid = React.useId()
  const reduce = useReducedMotion() ?? false
  const totalCount = entries.length

  const kindCounts = React.useMemo(
    () =>
      KINDS.reduce<Record<ChangelogKind, number>>(
        (counts, kind) => ({
          ...counts,
          [kind.id]: entries.filter((entry) => entry.kind === kind.id).length,
        }),
        { new: 0, improved: 0, fixed: 0 }
      ),
    [entries]
  )

  const monthOrder = React.useCallback(
    (key: string) => months.findIndex((month) => month.key === key),
    [months]
  )

  const [filters, setFilters] = React.useState<ChangelogKind[]>([])
  const [open, setOpen] = React.useState<string[]>(
    () => defaultOpen ?? (entries[0] ? [entries[0].id] : [])
  )
  const [active, setActive] = React.useState({
    key: months[0]?.key ?? "",
    direction: 1,
  })

  const scrollRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const groupRefs = React.useRef(new Map<string, HTMLElement>())
  const frameRef = React.useRef(0)

  const visible = React.useMemo(
    () =>
      entries.filter(
        (entry) => filters.length === 0 || filters.includes(entry.kind)
      ),
    [entries, filters]
  )

  const groups = React.useMemo(
    () =>
      months
        .map((month) => ({
          ...month,
          items: visible.filter((entry) => entry.month === month.key),
        }))
        .filter((group) => group.items.length > 0),
    [months, visible]
  )

  const current = groups.find((group) => group.key === active.key) ?? groups[0]

  const syncActiveMonth = React.useCallback(() => {
    const scroller = scrollRef.current
    if (!scroller || groups.length === 0) return
    const line = scroller.getBoundingClientRect().top + 28
    let key = groups[0]!.key
    for (const group of groups) {
      const element = groupRefs.current.get(group.key)
      if (element && element.getBoundingClientRect().top <= line) {
        key = group.key
      }
    }
    if (
      scroller.scrollTop > 0 &&
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    ) {
      key = groups[groups.length - 1]!.key
    }
    setActive((previous) =>
      previous.key === key
        ? previous
        : {
            key,
            direction: monthOrder(key) > monthOrder(previous.key) ? 1 : -1,
          }
    )
  }, [groups, monthOrder])

  const onScroll = React.useCallback(() => {
    if (frameRef.current) return
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = 0
      syncActiveMonth()
    })
  }, [syncActiveMonth])

  React.useEffect(() => {
    const list = listRef.current
    if (!list || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => onScroll())
    observer.observe(list)
    return () => observer.disconnect()
  }, [onScroll])

  React.useEffect(() => () => window.cancelAnimationFrame(frameRef.current), [])

  function toggleFilter(kind: ChangelogKind) {
    setFilters((previous) =>
      previous.includes(kind)
        ? previous.filter((item) => item !== kind)
        : [...previous, kind]
    )
  }

  function toggleEntry(id: string) {
    setOpen((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    )
  }

  function jumpTo(key: string) {
    const scroller = scrollRef.current
    const element = groupRefs.current.get(key)
    if (!scroller || !element) return
    const top =
      scroller.scrollTop +
      element.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top
    scroller.scrollTo({
      top: Math.max(0, top - 1),
      behavior: reduce ? "auto" : "smooth",
    })
  }

  const shownLabel =
    filters.length === 0
      ? `${totalCount} updates`
      : `${visible.length} of ${totalCount} updates`
  const layoutTransition: Transition = reduce ? INSTANT : SPRING_SMOOTH

  const [monthName, monthYear] = current ? current.label.split(" ") : ["", ""]

  return (
    <section
      data-slot="changelog-feed"
      aria-labelledby={`${uid}-title`}
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
        className
      )}
    >
      <header className="flex flex-col justify-between gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-start sm:px-6">
        <div className="space-y-1">
          <h2
            id={`${uid}-title`}
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <SubscribeControl reduce={reduce} onSubscribe={onSubscribe} />
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3 sm:px-6">
        <div
          role="group"
          aria-label="Filter by type"
          className="flex flex-wrap items-center gap-2"
        >
          {KINDS.map((kind) => {
            const on = filters.includes(kind.id)
            return (
              <button
                key={kind.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleFilter(kind.id)}
                className={cn(
                  "inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  on
                    ? "border-brand/40 bg-brand/15 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:border-border/80 hover:text-foreground"
                )}
              >
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ width: on ? 15 : 7, height: on ? 15 : 7 }}
                  transition={reduce ? INSTANT : SPRING_MORPH}
                  className={cn(
                    "relative inline-flex items-center justify-center rounded-full",
                    KIND_DOT_CLASS[kind.id]
                  )}
                >
                  <motion.span
                    initial={false}
                    animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
                    transition={
                      reduce
                        ? INSTANT
                        : { ...SPRING_SNAPPY, delay: on ? 0.04 : 0 }
                    }
                    className="inline-flex text-primary-foreground"
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </motion.span>
                </motion.span>
                <span>{kind.label}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {kindCounts[kind.id]}
                </span>
              </button>
            )
          })}

          <AnimatePresence initial={false}>
            {filters.length > 0 && (
              <motion.button
                key="clear"
                type="button"
                onClick={() => setFilters([])}
                initial={{ opacity: 0, x: -6, filter: "blur(2px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{
                  opacity: 0,
                  x: -4,
                  filter: "blur(2px)",
                  transition: { duration: 0.1 },
                }}
                transition={reduce ? INSTANT : SPRING_SNAPPY}
                className="cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Show all
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <p
          aria-hidden="true"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <motion.span
            layout="position"
            transition={layoutTransition}
            className="font-semibold text-foreground"
          >
            <RollingNumber value={visible.length} reduce={reduce} />
          </motion.span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={filters.length === 0 ? "all" : "some"}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={reduce ? INSTANT : { duration: 0.18 }}
            >
              {filters.length === 0 ? "updates" : `of ${totalCount} updates`}
            </motion.span>
          </AnimatePresence>
        </p>

        <p className="sr-only" role="status" aria-live="polite">
          {`Showing ${shownLabel}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card/95 px-5 py-2.5 backdrop-blur-sm sm:px-6">
        <div
          aria-hidden="true"
          className="flex items-baseline gap-2.5 overflow-hidden"
        >
          <span className="relative inline-flex min-w-32 text-sm font-semibold tracking-tight text-foreground">
            <AnimatePresence
              mode="popLayout"
              initial={false}
              custom={active.direction}
            >
              <motion.span
                key={current?.key ?? "none"}
                custom={active.direction}
                variants={riseVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={reduce ? INSTANT : SPRING_MORPH}
                className="inline-block"
              >
                {current ? (
                  <>
                    {monthName}
                    {monthYear && (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        {monthYear}
                      </span>
                    )}
                  </>
                ) : (
                  "No updates"
                )}
              </motion.span>
            </AnimatePresence>
          </span>
          <motion.span
            layout="position"
            transition={layoutTransition}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground"
          >
            <RollingNumber
              value={current?.items.length ?? 0}
              reduce={reduce}
            />
            <span>{current?.items.length === 1 ? "update" : "updates"}</span>
          </motion.span>
        </div>

        <nav
          aria-label="Jump to month"
          className="inline-flex items-center gap-0.5 rounded-full border border-border bg-muted/50 p-0.5"
        >
          {groups.map((group) => {
            const selected = group.key === current?.key
            return (
              <button
                key={group.key}
                type="button"
                aria-label={`Jump to ${group.label}`}
                aria-current={selected ? "true" : undefined}
                onClick={() => jumpTo(group.key)}
                className={cn(
                  "relative cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  selected
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {selected && (
                  <motion.span
                    layoutId={`${uid}-month-pill`}
                    transition={reduce ? INSTANT : SPRING_MORPH}
                    className="absolute inset-0 rounded-full bg-background shadow-xs"
                  />
                )}
                <span className="relative z-10">{group.short}</span>
              </button>
            )
          })}
        </nav>
      </div>

      <motion.div
        layoutScroll
        ref={scrollRef}
        onScroll={onScroll}
        tabIndex={0}
        aria-label="Release notes"
        style={{ maxHeight }}
        className="overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <div ref={listRef}>
          <AnimatePresence mode="popLayout" initial={false}>
            {groups.map((group, index) => (
              <motion.section
                key={group.key}
                layout="position"
                aria-labelledby={`${uid}-${group.key}`}
                ref={(element: HTMLElement | null) => {
                  if (element) groupRefs.current.set(group.key, element)
                  else groupRefs.current.delete(group.key)
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.14 } }}
                transition={{
                  layout: layoutTransition,
                  opacity: { duration: reduce ? 0 : 0.18 },
                }}
              >
                <h3
                  id={`${uid}-${group.key}`}
                  className={cn(
                    index === 0
                      ? "sr-only"
                      : "border-y border-border bg-muted/40 px-5 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:px-6"
                  )}
                >
                  {group.label}
                </h3>
                <ul>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {group.items.map((entry) => (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        open={open.includes(entry.id)}
                        onToggle={() => toggleEntry(entry.id)}
                        reduce={reduce}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              </motion.section>
            ))}
          </AnimatePresence>

          {endNote && (
            <motion.p
              layout="position"
              transition={{ layout: layoutTransition }}
              className="border-t border-border/70 px-5 py-5 text-center text-xs text-muted-foreground sm:px-6"
            >
              {endNote}
            </motion.p>
          )}
        </div>
      </motion.div>
    </section>
  )
}

export default ChangelogFeed
