"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  animate,
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react"
import { ArrowRight, Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
} from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"

export type NewsletterVariant = "inline" | "card"

export type NewsletterStoryPattern =
  | "rings"
  | "bars"
  | "grid"
  | "waves"
  | "arch"
  | "dots"

export interface NewsletterStory {
  title: string
  minutes: number
  imageUrl?: string
  pattern?: NewsletterStoryPattern
  tone?: "brand" | "secondary" | "muted"
}

export interface NewsletterIssue {
  number: number
  date: string
  subject: string
  stories: NewsletterStory[]
}

export interface NewsletterPublication {
  name: string
  /** Lands on the front of the stack addressed to the new subscriber upon success. */
  upcoming: NewsletterIssue
  /** Recent issues, newest first. Up to three are stacked. */
  recent: NewsletterIssue[]
}

export interface NewsletterReader {
  name: string
  initials: string
  imageUrl?: string
}

export interface NewsletterSignupProps {
  /** `inline` places the copy and form beside the issue stack; `card` stacks them inside a framed card. */
  variant?: NewsletterVariant
  title?: string
  description?: string
  placeholder?: string
  buttonLabel?: string
  privacyNote?: React.ReactNode
  privacyLink?: { label: string; href: string } | null
  readers?: { count: number; faces: NewsletterReader[] } | null
  publication?: NewsletterPublication | null
  /** Called with a valid, trimmed email. Reject to show an error; resolve to trigger the success state. */
  onSubscribe?: (email: string) => void | Promise<void>
  className?: string
}

type Phase = "idle" | "sending" | "done"
interface Problem {
  kind: "invalid" | "failed"
  text: string
}

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1]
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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const STEP = 12

const MESSAGES = {
  empty: "Enter your email address",
  format: "Enter an email like name@company.com",
  failed: "That didn't go through. Your email is kept, so try again.",
}

const DEFAULT_COPY = {
  inline: {
    title: "Five minutes on interface craft, every Friday",
    description:
      "Three links worth your time and one short essay on the details that make software feel right.",
  },
  card: {
    title: "Get the next issue on Friday",
    description:
      "Three links and one short essay on interface craft. Five minutes, once a week.",
  },
  privacy: "No tracking pixels. Unsubscribe with one click.",
  privacyLink: { label: "Privacy policy", href: "#privacy" },
}

const DEFAULT_PUBLICATION: NewsletterPublication = {
  name: "Margins",
  upcoming: {
    number: 149,
    date: "Friday, October 2",
    subject: "Designing for the second visit, not the first",
    stories: [
      {
        title: "Empty states that invite a first step",
        minutes: 5,
        pattern: "arch",
        tone: "brand",
      },
      {
        title: "Texture without noise, from a ceramics studio",
        minutes: 4,
        pattern: "rings",
        tone: "secondary",
      },
      {
        title: "How a concert hall seats two thousand people",
        minutes: 7,
        pattern: "bars",
        tone: "muted",
      },
    ],
  },
  recent: [
    {
      number: 148,
      date: "Friday, September 25",
      subject: "Why the best settings pages feel quiet",
      stories: [
        {
          title: "What a sunroom teaches about contrast",
          minutes: 4,
          pattern: "grid",
          tone: "brand",
        },
        {
          title: "The case for a single accent color",
          minutes: 3,
          pattern: "dots",
          tone: "secondary",
        },
        {
          title: "Lisbon tram signs and wayfinding at scale",
          minutes: 6,
          pattern: "waves",
          tone: "muted",
        },
      ],
    },
    {
      number: 147,
      date: "Friday, September 18",
      subject: "Springs that settle instead of bounce",
      stories: [
        {
          title: "Reading the ridge line of an animation curve",
          minutes: 5,
          pattern: "waves",
          tone: "brand",
        },
        {
          title: "A table lamp and the warmth of dark mode",
          minutes: 3,
          pattern: "rings",
          tone: "secondary",
        },
        {
          title: "Curves in architecture and in corners",
          minutes: 4,
          pattern: "arch",
          tone: "muted",
        },
      ],
    },
    {
      number: 146,
      date: "Friday, September 11",
      subject: "Copy that sounds like a person",
      stories: [
        {
          title: "Error messages that take the blame",
          minutes: 4,
          pattern: "bars",
          tone: "brand",
        },
        {
          title: "Writing buttons as verbs",
          minutes: 3,
          pattern: "dots",
          tone: "secondary",
        },
        {
          title: "Tone of voice at the dinner table",
          minutes: 5,
          pattern: "grid",
          tone: "muted",
        },
      ],
    },
  ],
}

const DEFAULT_READERS: { count: number; faces: NewsletterReader[] } = {
  count: 12480,
  faces: [
    { name: "Jasmine Brooks", initials: "JB" },
    { name: "Daniel Kim", initials: "DK" },
    { name: "Ava Mitchell", initials: "AM" },
  ],
}

function validateEmail(value: string): Problem | null {
  const email = value.trim()
  if (!email) return { kind: "invalid", text: MESSAGES.empty }
  if (!EMAIL_PATTERN.test(email)) return { kind: "invalid", text: MESSAGES.format }
  return null
}

const swapIn = { opacity: 0, y: 5, filter: "blur(2px)" }
const swapShown = { opacity: 1, y: 0, filter: "blur(0px)" }
const swapOut = {
  opacity: 0,
  y: -5,
  filter: "blur(2px)",
  transition: { duration: 0.14, ease: EASE_STANDARD },
}
const fadeIn = { opacity: 0 }
const fadeOut = { opacity: 0, transition: { duration: 0.08 } }

function AnimatedCount({
  value,
  reduced,
}: {
  value: number
  reduced: boolean
}) {
  const [display, setDisplay] = React.useState(value)
  const prev = React.useRef(value)

  React.useEffect(() => {
    if (reduced) {
      prev.current = value
      return
    }
    const controls = animate(prev.current, value, {
      duration: 0.32,
      ease: EASE_ENTER,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    prev.current = value
    return () => controls.stop()
  }, [reduced, value])

  return (
    <span className="tabular-nums">
      {(reduced ? value : display).toLocaleString()}
    </span>
  )
}

function StoryThumb({ story }: { story: NewsletterStory }) {
  const [failed, setFailed] = React.useState(false)
  const toneClass =
    story.tone === "brand"
      ? "bg-brand/15 text-brand border-brand/25"
      : story.tone === "secondary"
        ? "bg-brand-secondary/15 text-brand-secondary border-brand-secondary/25"
        : "bg-muted text-muted-foreground border-border"

  if (story.imageUrl && !failed) {
    return (
      <img
        src={story.imageUrl}
        alt=""
        onError={() => setFailed(true)}
        className="size-9 shrink-0 rounded-lg border border-border object-cover"
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border",
        toneClass
      )}
    >
      <svg
        viewBox="0 0 36 36"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        {story.pattern === "rings" && (
          <>
            <circle cx="18" cy="18" r="11" opacity="0.45" />
            <circle cx="18" cy="18" r="6" />
          </>
        )}
        {story.pattern === "bars" && (
          <>
            <path d="M9 25V15" strokeLinecap="round" />
            <path d="M18 25V10" strokeLinecap="round" />
            <path d="M27 25V18" strokeLinecap="round" />
          </>
        )}
        {story.pattern === "grid" && (
          <>
            <rect x="8" y="8" width="8" height="8" rx="2" />
            <rect x="20" y="8" width="8" height="8" rx="2" opacity="0.5" />
            <rect x="8" y="20" width="8" height="8" rx="2" opacity="0.5" />
            <rect x="20" y="20" width="8" height="8" rx="2" />
          </>
        )}
        {story.pattern === "waves" && (
          <>
            <path d="M6 14c4-4 8-4 12 0s8 4 12 0" strokeLinecap="round" />
            <path
              d="M6 22c4-4 8-4 12 0s8 4 12 0"
              strokeLinecap="round"
              opacity="0.5"
            />
          </>
        )}
        {story.pattern === "dots" && (
          <>
            <circle cx="12" cy="13" r="2.2" fill="currentColor" stroke="none" />
            <circle cx="23" cy="13" r="2.2" fill="currentColor" stroke="none" opacity="0.45" />
            <circle cx="12" cy="23" r="2.2" fill="currentColor" stroke="none" opacity="0.45" />
            <circle cx="23" cy="23" r="2.2" fill="currentColor" stroke="none" />
          </>
        )}
        {(!story.pattern || story.pattern === "arch") && (
          <>
            <path d="M9 26V17a9 9 0 0 1 18 0v9" strokeLinecap="round" />
            <path d="M14 26v-7a4 4 0 0 1 8 0v7" strokeLinecap="round" opacity="0.55" />
          </>
        )}
      </svg>
    </span>
  )
}

function IssueCard({
  issue,
  name,
  to,
}: {
  issue: NewsletterIssue
  name: string
  to?: string
}) {
  return (
    <>
      <header className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5">
        <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
          {name}
        </span>
        <Badge variant={to ? "brand" : "secondary"} className="h-5 px-2 text-[10px]">
          Issue {issue.number}
        </Badge>
      </header>

      <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground">
        <span>{issue.date}</span>
        {to && (
          <>
            <span aria-hidden="true">&middot;</span>
            <span className="truncate font-medium text-brand">To {to}</span>
          </>
        )}
      </p>

      <h3 className="mt-1 text-sm font-semibold tracking-tight text-foreground">
        {issue.subject}
      </h3>

      <ul className="mt-3 space-y-2">
        {issue.stories.slice(0, 3).map((story) => (
          <li key={story.title} className="flex items-center gap-2.5">
            <StoryThumb story={story} />
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground/90">
              {story.title}
            </span>
            <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
              {story.minutes} min
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

interface Placement {
  depth: number
  upcoming: boolean
}

const stackVariants: Variants = {
  placed: ({ depth }: Placement) => ({
    opacity: 1 - depth * 0.16,
    y: -depth * STEP,
    scale: 1 - depth * 0.045,
  }),
  away: ({ upcoming }: Placement) =>
    upcoming
      ? { opacity: 0, y: 48, scale: 1 }
      : { opacity: 0, y: -3 * STEP, scale: 1 - 3 * 0.045 },
}

const stackSettle: Transition = {
  ...SPRING_SMOOTH,
  opacity: { duration: 0.12, ease: EASE_STANDARD },
}
const stackStill: Transition = { duration: 0, opacity: { duration: 0.12 } }

function IssueStack({
  publication,
  delivered,
  to,
  reduced,
}: {
  publication: NewsletterPublication
  delivered: boolean
  to: string
  reduced: boolean
}) {
  const issues = (
    delivered
      ? [publication.upcoming, ...publication.recent]
      : publication.recent
  ).slice(0, 3)

  return (
    <div className="relative pt-7">
      {/* Unseen sizer keeps stack height stable across transitions */}
      <div
        aria-hidden="true"
        className="invisible rounded-2xl border border-border p-4"
      >
        <IssueCard
          issue={publication.upcoming}
          name={publication.name}
          to={to || "reader@example.com"}
        />
      </div>

      <AnimatePresence initial={false}>
        {issues.map((issue, depth) => {
          const upcoming = issue === publication.upcoming
          const placement: Placement = { depth, upcoming }

          return (
            <motion.article
              key={issue.number}
              aria-hidden={depth > 0 ? true : undefined}
              aria-label={
                depth === 0
                  ? `${publication.name}, issue ${issue.number}`
                  : undefined
              }
              custom={placement}
              variants={stackVariants}
              initial="away"
              animate="placed"
              exit="away"
              transition={reduced ? stackStill : stackSettle}
              style={{ zIndex: 3 - depth }}
              className={cn(
                "absolute inset-x-0 bottom-0 origin-top rounded-2xl border bg-background p-4 shadow-sm",
                upcoming && depth === 0
                  ? "border-brand/45 ring-1 ring-brand/20"
                  : "border-border"
              )}
            >
              <IssueCard
                issue={issue}
                name={publication.name}
                to={upcoming ? to : undefined}
              />
            </motion.article>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

function ReadersBar({
  readers,
  done,
  reduced,
}: {
  readers: { count: number; faces: NewsletterReader[] }
  done: boolean
  reduced: boolean
}) {
  return (
    <div className="mt-4 flex items-center justify-center gap-2.5 text-xs text-muted-foreground">
      <AvatarGroup aria-hidden="true" className="-space-x-2">
        {readers.faces.slice(0, 3).map((face) => (
          <Avatar key={face.name} size="sm" className="size-6 text-[10px]">
            {face.imageUrl && (
              <AvatarImage src={face.imageUrl} alt={face.name} />
            )}
            <AvatarFallback>{face.initials}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>

      <span className="inline-flex items-baseline">
        <strong className="font-semibold text-foreground">
          <AnimatedCount
            value={readers.count + (done ? 1 : 0)}
            reduced={reduced}
          />
        </strong>
        <span className="ml-1">readers</span>
        <AnimatePresence initial={false}>
          {done && (
            <motion.span
              key="you"
              initial={reduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, width: "auto" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, width: 0 }}
              transition={
                reduced
                  ? { duration: 0.1 }
                  : {
                      width: SPRING_SMOOTH,
                      opacity: {
                        duration: 0.2,
                        ease: EASE_ENTER,
                        delay: 0.1,
                      },
                    }
              }
              className="inline-block overflow-hidden whitespace-nowrap font-medium text-brand"
            >
              , including you
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </div>
  )
}

export const NewsletterSignup = React.forwardRef<
  HTMLElement,
  NewsletterSignupProps
>(function NewsletterSignup(
  {
    variant = "inline",
    title,
    description,
    placeholder = "you@company.com",
    buttonLabel = "Subscribe",
    privacyNote = DEFAULT_COPY.privacy,
    privacyLink = DEFAULT_COPY.privacyLink,
    readers = DEFAULT_READERS,
    publication = DEFAULT_PUBLICATION,
    onSubscribe,
    className,
  },
  ref
) {
  const id = React.useId()
  const reduced = Boolean(useReducedMotion())
  const [email, setEmail] = React.useState("")
  const [problem, setProblem] = React.useState<Problem | null>(null)
  const [tried, setTried] = React.useState(false)
  const [phase, setPhase] = React.useState<Phase>("idle")
  const [sentTo, setSentTo] = React.useState("")

  const inputRef = React.useRef<HTMLInputElement>(null)
  const againRef = React.useRef<HTMLButtonElement>(null)
  const busyRef = React.useRef(false)
  const refocusRef = React.useRef(false)
  const [pillRef, animatePill] = useAnimate<HTMLDivElement>()

  const copy = DEFAULT_COPY[variant]

  React.useEffect(() => {
    if (phase === "idle" && refocusRef.current) {
      refocusRef.current = false
      inputRef.current?.focus()
    }
    if (phase === "done") {
      againRef.current?.focus()
    }
  }, [phase])

  function shake() {
    if (reduced || !pillRef.current) return
    animatePill(
      pillRef.current,
      { x: [0, -6, 5, -3, 1, 0] },
      { duration: 0.34, ease: "easeOut" }
    )
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busyRef.current || phase !== "idle") return
    setTried(true)
    const found = validateEmail(email)
    setProblem(found)
    if (found) {
      shake()
      inputRef.current?.focus()
      return
    }

    const value = email.trim()
    busyRef.current = true
    setPhase("sending")
    try {
      await (onSubscribe
        ? onSubscribe(value)
        : new Promise<void>((resolve) => window.setTimeout(resolve, 850)))
      setSentTo(value)
      setPhase("done")
    } catch {
      setPhase("idle")
      setProblem({ kind: "failed", text: MESSAGES.failed })
      shake()
    } finally {
      busyRef.current = false
    }
  }

  function reset() {
    setEmail("")
    setProblem(null)
    setTried(false)
    refocusRef.current = true
    setPhase("idle")
  }

  const done = phase === "done"
  const sending = phase === "sending"
  const messageId = `${id}-message`
  const labelKey = done
    ? "done"
    : sending
      ? "sending"
      : problem?.kind === "failed"
        ? "retry"
        : "idle"

  const buttonLabels: Record<string, React.ReactNode> = {
    idle: (
      <>
        <span>{buttonLabel}</span>
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </>
    ),
    retry: (
      <>
        <span>Try again</span>
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </>
    ),
    sending: (
      <>
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        <span>Subscribing</span>
      </>
    ),
    done: (
      <>
        <svg
          className="size-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <motion.path
            d="M5 12.5l4.5 4.5L19 7.5"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduced ? 0 : 0.34, ease: EASE_ENTER, delay: 0.1 }}
          />
        </svg>
        <span>Subscribed</span>
      </>
    ),
  }

  const formNode = (
    <form
      onSubmit={submit}
      noValidate
      aria-label={title ?? copy.title}
      className="mt-5 w-full space-y-2.5"
    >
      <motion.div
        ref={pillRef}
        className={cn(
          "flex flex-col gap-2 rounded-2xl border bg-background p-1.5 shadow-xs transition-colors sm:flex-row sm:items-center sm:rounded-full",
          problem
            ? "border-destructive ring-2 ring-destructive/20"
            : done
              ? "border-brand/45 bg-brand/[0.04]"
              : "border-input focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/40"
        )}
      >
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          ref={inputRef}
          id={`${id}-email`}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          enterKeyHint="send"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          value={email}
          readOnly={phase !== "idle"}
          aria-invalid={problem?.kind === "invalid" ? true : undefined}
          aria-describedby={messageId}
          onBlur={() => {
            if (email.trim() && !tried && phase === "idle") {
              setTried(true)
              setProblem(validateEmail(email))
            }
          }}
          onChange={(event) => {
            setEmail(event.target.value)
            if (tried) setProblem(validateEmail(event.target.value))
            else if (problem) setProblem(null)
          }}
          className="h-9 min-w-0 flex-1 bg-transparent px-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />

        <motion.button
          type={done ? "button" : "submit"}
          aria-busy={sending || undefined}
          aria-disabled={sending || done || undefined}
          tabIndex={done ? -1 : undefined}
          whileTap={{ scale: reduced || sending || done ? 1 : 0.97 }}
          transition={SPRING_SNAPPY}
          className={cn(
            "relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl px-4 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:rounded-full",
            done
              ? "border border-brand/35 bg-brand/15 text-brand"
              : "bg-primary text-primary-foreground hover:opacity-90"
          )}
        >
          <span className="relative inline-grid place-items-center">
            {Object.keys(buttonLabels).map((key) => (
              <span
                key={key}
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {buttonLabels[key]}
              </span>
            ))}
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={labelKey}
                initial={reduced ? fadeIn : swapIn}
                animate={swapShown}
                exit={reduced ? fadeOut : swapOut}
                transition={{
                  duration: reduced ? 0.08 : 0.2,
                  ease: EASE_ENTER,
                }}
                className="col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {buttonLabels[labelKey]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.button>
      </motion.div>

      <div aria-live="polite" className="min-h-5 px-1">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.p
            key={problem ? `problem-${problem.text}` : done ? "done" : "note"}
            id={messageId}
            role={problem ? "alert" : undefined}
            initial={reduced ? fadeIn : swapIn}
            animate={swapShown}
            exit={reduced ? fadeOut : swapOut}
            transition={{
              duration: reduced ? 0.08 : 0.2,
              ease: EASE_ENTER,
            }}
            className={cn(
              "text-xs",
              problem
                ? "text-destructive"
                : done
                  ? "text-brand"
                  : "text-muted-foreground"
            )}
          >
            {problem?.text ??
              (done ? (
                <>
                  Check your inbox to confirm.
                  <span className="sr-only">
                    {" "}
                    The confirmation link went to {sentTo}.
                  </span>{" "}
                  <button
                    ref={againRef}
                    type="button"
                    onClick={reset}
                    className="cursor-pointer font-medium text-foreground underline underline-offset-4 hover:text-brand"
                  >
                    Use a different email
                  </button>
                </>
              ) : (
                <>
                  {privacyNote}
                  {privacyLink && (
                    <>
                      {" "}
                      <a
                        href={privacyLink.href}
                        className="underline underline-offset-4 transition-colors hover:text-foreground"
                      >
                        {privacyLink.label}
                      </a>
                    </>
                  )}
                </>
              ))}
          </motion.p>
        </AnimatePresence>
      </div>
    </form>
  )

  if (variant === "card") {
    return (
      <section
        ref={ref}
        data-slot="newsletter-signup"
        data-variant="card"
        aria-labelledby={`${id}-title`}
        className={cn("mx-auto w-full max-w-md", className)}
      >
        <div className="overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-xs">
          {publication && (
            <div className="border-b border-border bg-muted/40 px-5 pt-4 pb-5">
              <IssueStack
                publication={publication}
                delivered={done}
                to={sentTo}
                reduced={reduced}
              />
            </div>
          )}

          <div className="p-6 text-center">
            <h2
              id={`${id}-title`}
              className="text-xl font-bold tracking-tight text-foreground"
            >
              {title ?? copy.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {description ?? copy.description}
            </p>
            {formNode}
            {readers && (
              <ReadersBar readers={readers} done={done} reduced={reduced} />
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={ref}
      data-slot="newsletter-signup"
      data-variant="inline"
      aria-labelledby={`${id}-title`}
      className={cn(
        "w-full overflow-hidden rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-xs sm:p-10",
        className
      )}
    >
      <div
        className={cn(
          "grid grid-cols-1 items-center gap-8",
          (publication || readers) &&
            "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.95fr)] lg:gap-12"
        )}
      >
        <div>
          <h2
            id={`${id}-title`}
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            {title ?? copy.title}
          </h2>
          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description ?? copy.description}
          </p>
          {formNode}
        </div>

        {(publication || readers) && (
          <div className="mx-auto w-full max-w-md">
            {publication && (
              <IssueStack
                publication={publication}
                delivered={done}
                to={sentTo}
                reduced={reduced}
              />
            )}
            {readers && (
              <ReadersBar readers={readers} done={done} reduced={reduced} />
            )}
          </div>
        )}
      </div>
    </section>
  )
})

NewsletterSignup.displayName = "NewsletterSignup"

export default NewsletterSignup
