"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowUpRight, Check, Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export type SiteFooterVariant = "columns" | "minimal" | "logo"

export interface SiteFooterLink {
  label: string
  href?: string
  /** Opens in a new tab and shows an outward arrow. */
  external?: boolean
}

export interface SiteFooterColumn {
  title: string
  links: SiteFooterLink[]
}

export interface SiteFooterNewsletter {
  title?: string
  description?: string
  placeholder?: string
  /** Called with a valid address. Reject to show an error; resolve to show the subscribed state. */
  onSubscribe?: (email: string) => void | Promise<void>
}

export interface SiteFooterStatus {
  label: string
  tone?: "success" | "warning" | "danger"
  href?: string
}

export interface SiteFooterProps {
  /** `columns` pairs a newsletter with link columns, `minimal` is a quiet two-row layout, `logo` ends in an oversized fading arch mark. */
  variant?: SiteFooterVariant
  brand?: { name: string; href?: string; mark?: React.ReactNode }
  /** One short line under the brand. */
  tagline?: string
  columns?: SiteFooterColumn[]
  /** Links for the minimal variant. Defaults to the first link of each column + first two legal links. */
  links?: SiteFooterLink[]
  /** Small links beside the copyright, such as Privacy and Terms. */
  legal?: SiteFooterLink[]
  socials?: SiteFooterLink[]
  /** Newsletter signup (shown in `columns` variant). Pass null to hide it. */
  newsletter?: SiteFooterNewsletter | null
  /** System status link. Pass null to hide it. */
  status?: SiteFooterStatus | null
  /** Year in the copyright line. */
  year?: number
  /** Called for every link that is pressed. Links without an href render as buttons and only call this. */
  onNavigate?: (link: SiteFooterLink) => void
  className?: string
}

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1]
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const DEFAULT_COLUMNS: SiteFooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Components" },
      { label: "Blocks" },
      { label: "Templates" },
      { label: "Pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation" },
      { label: "Changelog" },
      { label: "Guides" },
      { label: "Figma kit", external: true },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About" },
      { label: "Customers" },
      { label: "Careers" },
      { label: "Contact" },
    ],
  },
]

const DEFAULT_LEGAL: SiteFooterLink[] = [
  { label: "Privacy" },
  { label: "Terms" },
  { label: "Licenses" },
]

const DEFAULT_SOCIALS: SiteFooterLink[] = [
  { label: "X", external: true },
  { label: "GitHub", external: true },
  { label: "LinkedIn", external: true },
]

const DEFAULT_NEWSLETTER: SiteFooterNewsletter = {
  title: "Get the monthly release notes",
  description: "One email a month. Unsubscribe anytime.",
}

const STATUS_DOT_CLASS: Record<NonNullable<SiteFooterStatus["tone"]>, string> = {
  success: "bg-brand-secondary",
  warning: "bg-brand",
  danger: "bg-destructive",
}

function FooterLink({
  link,
  onNavigate,
  className,
}: {
  link: SiteFooterLink
  onNavigate?: (link: SiteFooterLink) => void
  className?: string
}) {
  const content = (
    <>
      <span>{link.label}</span>
      {link.external && (
        <ArrowUpRight
          className="size-3 shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
    </>
  )

  const baseClass = cn(
    "group inline-flex cursor-pointer items-center gap-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:text-foreground focus-visible:underline",
    className
  )

  const handleClick = () => onNavigate?.(link)

  if (link.href) {
    return (
      <a
        className={baseClass}
        href={link.href}
        onClick={handleClick}
        {...(link.external
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        {content}
      </a>
    )
  }

  return (
    <button type="button" className={baseClass} onClick={handleClick}>
      {content}
    </button>
  )
}

function BrandArchMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="5.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 48V29C9 15 19 7 32 7s23 8 23 22v19" />
      <path d="M20 48V31c0-8 5-13 12-13s12 5 12 13v17" />
      <path d="M32 38v10" />
    </svg>
  )
}

function FooterNewsletterForm({
  title,
  description,
  placeholder = "you@example.com",
  onSubscribe,
}: SiteFooterNewsletter) {
  const id = React.useId()
  const reduced = Boolean(useReducedMotion())
  const [email, setEmail] = React.useState("")
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle")
  const [error, setError] = React.useState<string | null>(null)
  const [touched, setTouched] = React.useState(false)

  const validate = (value: string) =>
    !value.trim()
      ? "Enter your email address"
      : EMAIL_PATTERN.test(value.trim())
        ? null
        : "That email doesn't look right"

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state !== "idle") return
    setTouched(true)
    const problem = validate(email)
    setError(problem)
    if (problem) return

    setState("loading")
    try {
      await (onSubscribe
        ? onSubscribe(email.trim())
        : new Promise<void>((resolve) => window.setTimeout(resolve, 750)))
      setState("done")
    } catch {
      setState("idle")
      setError("We couldn't subscribe you. Try again in a moment.")
    }
  }

  const message =
    state === "done"
      ? `Check ${email.trim()} to confirm.`
      : (error ?? description)
  const tone = state === "done" ? "success" : error ? "error" : "hint"

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={title ? `${id}-title` : undefined}
      className="mt-5 max-w-sm space-y-2.5"
    >
      {title && (
        <h3
          id={`${id}-title`}
          className="text-sm font-medium tracking-tight text-foreground"
        >
          {title}
        </h3>
      )}

      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`${id}-email`}>
          Email address
        </label>
        <Input
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={placeholder}
          value={email}
          readOnly={state !== "idle"}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-message`}
          onChange={(event) => {
            setEmail(event.target.value)
            if (touched) setError(validate(event.target.value))
          }}
          onBlur={() => {
            if (email) {
              setTouched(true)
              setError(validate(email))
            }
          }}
          className="h-9 flex-1 text-sm"
        />
        <Button
          type="submit"
          size="sm"
          variant={state === "done" ? "secondary" : "glow"}
          disabled={state === "loading"}
          aria-disabled={state === "done" || undefined}
          className="h-9 shrink-0 px-3.5"
        >
          {state === "loading" ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>Joining</span>
            </>
          ) : state === "done" ? (
            <>
              <Check className="size-3.5 text-brand" aria-hidden="true" />
              <span>Subscribed</span>
            </>
          ) : (
            "Subscribe"
          )}
        </Button>
      </div>

      <div id={`${id}-message`} aria-live="polite" className="min-h-4">
        <AnimatePresence initial={false} mode="popLayout">
          {message && (
            <motion.p
              key={message}
              role={tone === "error" ? "alert" : undefined}
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: 4, filter: "blur(2px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      y: -4,
                      filter: "blur(2px)",
                      transition: { duration: 0.1 },
                    }
              }
              transition={{ duration: reduced ? 0 : 0.2, ease: EASE_ENTER }}
              className={cn(
                "text-xs",
                tone === "error"
                  ? "text-destructive"
                  : tone === "success"
                    ? "text-brand"
                    : "text-muted-foreground"
              )}
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  )
}

export const SiteFooter = React.forwardRef<HTMLElement, SiteFooterProps>(
  function SiteFooter(
    {
      variant = "columns",
      brand = { name: "Composents" },
      tagline = "Interface components that move with intent.",
      columns = DEFAULT_COLUMNS,
      links,
      legal = DEFAULT_LEGAL,
      socials = DEFAULT_SOCIALS,
      newsletter = DEFAULT_NEWSLETTER,
      status = { label: "All systems normal", tone: "success" },
      year = new Date().getFullYear(),
      onNavigate,
      className,
    },
    ref
  ) {
    const reduced = Boolean(useReducedMotion())
    const gradientId = React.useId().replace(/:/g, "")

    const brandNode = (
      <span className="inline-flex items-center gap-2">
        <span className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-muted/60 text-brand">
          {brand.mark ?? <BrandArchMark className="size-4" />}
        </span>
        <FooterLink
          link={{ label: brand.name, href: brand.href }}
          onNavigate={onNavigate}
          className="text-base font-semibold tracking-tight text-foreground"
        />
      </span>
    )

    const statusTone = status?.tone ?? "success"
    const statusInner = status && (
      <>
        <span className="relative flex size-2" aria-hidden="true">
          <span
            className={cn(
              "inline-flex size-2 rounded-full",
              STATUS_DOT_CLASS[statusTone]
            )}
          />
        </span>
        <span>{status.label}</span>
      </>
    )

    const statusClass =
      "inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-border/80 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"

    const statusNode =
      status &&
      (status.href ? (
        <a
          className={statusClass}
          href={status.href}
          onClick={() => onNavigate?.({ label: status.label, href: status.href })}
        >
          {statusInner}
        </a>
      ) : (
        <button
          type="button"
          className={statusClass}
          onClick={() => onNavigate?.({ label: status.label })}
        >
          {statusInner}
        </button>
      ))

    const socialNode = socials.length > 0 && (
      <ul aria-label="Social" className="flex flex-wrap items-center gap-4">
        {socials.map((link) => (
          <li key={link.label}>
            <FooterLink
              link={link}
              onNavigate={onNavigate}
              className="text-xs"
            />
          </li>
        ))}
      </ul>
    )

    if (variant === "minimal") {
      const rowLinks =
        links ??
        columns
          .map((column) => column.links[0])
          .filter((link): link is SiteFooterLink => Boolean(link))
          .concat(legal.slice(0, 2))

      return (
        <footer
          ref={ref}
          data-slot="site-footer"
          data-variant="minimal"
          className={cn(
            "w-full rounded-2xl border border-border bg-card px-6 py-6 text-card-foreground shadow-xs sm:px-8",
            className
          )}
        >
          <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
            {brandNode}
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {rowLinks.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="flex flex-col justify-between gap-4 pt-5 sm:flex-row sm:items-center">
            <span className="text-xs text-muted-foreground">
              &copy; {year} {brand.name}. {tagline}
            </span>
            <div className="flex flex-wrap items-center gap-4">
              {statusNode}
              {socialNode}
            </div>
          </div>
        </footer>
      )
    }

    return (
      <footer
        ref={ref}
        data-slot="site-footer"
        data-variant={variant}
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs",
          className
        )}
      >
        <div className="grid grid-cols-1 gap-10 px-6 py-10 sm:px-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)] lg:gap-12">
          <div>
            {brandNode}
            {tagline && (
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {tagline}
              </p>
            )}
            {newsletter && variant === "columns" && (
              <FooterNewsletterForm {...newsletter} />
            )}
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3"
          >
            {columns.map((column) => (
              <div key={column.title} className="space-y-3">
                <h2 className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  {column.title}
                </h2>
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink link={link} onNavigate={onNavigate} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col justify-between gap-4 border-t border-border/70 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-xs text-muted-foreground">
              &copy; {year} {brand.name}
            </span>
            {legal.length > 0 && (
              <ul
                aria-label="Legal"
                className="flex flex-wrap items-center gap-4"
              >
                {legal.map((link) => (
                  <li key={link.label}>
                    <FooterLink
                      link={link}
                      onNavigate={onNavigate}
                      className="text-xs"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {statusNode}
            {socialNode}
          </div>
        </div>

        {variant === "logo" && (
          <motion.div
            aria-hidden="true"
            initial={reduced ? false : { opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: reduced ? 0 : 0.85, ease: EASE_ENTER }}
            className="pointer-events-none flex justify-center overflow-hidden px-6 pt-2 [mask-image:linear-gradient(to_bottom,black_20%,transparent_100%)]"
          >
            <svg
              viewBox="0 3.5 64 30"
              fill="none"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              preserveAspectRatio="xMidYMin meet"
              className="h-auto w-full max-w-2xl opacity-45"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" style={{ stopColor: "var(--brand)" }} />
                  <stop
                    offset="1"
                    style={{ stopColor: "var(--brand-secondary)" }}
                  />
                </linearGradient>
              </defs>
              <g stroke={`url(#${gradientId})`}>
                <path d="M9 48V29C9 15 19 7 32 7s23 8 23 22v19" />
                <path d="M20 48V31c0-8 5-13 12-13s12 5 12 13v17" />
                <path d="M32 38v10" />
              </g>
            </svg>
          </motion.div>
        )}
      </footer>
    )
  }
)

SiteFooter.displayName = "SiteFooter"

export default SiteFooter
