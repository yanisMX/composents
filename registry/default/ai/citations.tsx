"use client"

import * as React from "react"
import { BookOpenText, ChevronDown, ExternalLink, Globe2 } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const
const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const

export interface CitationItem {
  /** Unique key matched by a `Citation` marker's `citationId`. */
  id: string
  /** Source name shown as the row's main text. */
  title: React.ReactNode
  /** Muted host or publisher metadata. */
  domain?: React.ReactNode
  /** Optional link opened in a new tab. */
  url?: string
  /** Optional icon replacing the default globe/favicon indicator. */
  icon?: React.ReactNode
}

export interface CitationsProps {
  /** Sources listed in order, numbered from 1. */
  citations: CitationItem[]
  /** Toggle button label. Default: "Sources" */
  title?: React.ReactNode
  /** Controlled open state. */
  open?: boolean
  /** Initial open state when uncontrolled. Default: false */
  defaultOpen?: boolean
  /** Called when expanded/collapsed. */
  onOpenChange?: (open: boolean) => void
  /** Prefix for anchor targets linked by inline `Citation` markers. */
  idPrefix?: string
  className?: string
}

export interface CitationProps {
  /** Id of the `CitationItem` this inline marker links to. */
  citationId: string
  /** Number displayed inside the badge. */
  index: number
  /** Must match the related `Citations` `idPrefix`. */
  idPrefix: string
  /** Accessible name for the marker link. */
  label?: string
  className?: string
}

export interface CitationListProps {
  citations: CitationItem[]
  idPrefix?: string
  highlightedId?: string
  className?: string
}

export interface CitationStackProps {
  citations: CitationItem[]
  limit?: number
  className?: string
}

function citationTargetId(prefix: string, citationId: string) {
  return `${prefix}-${citationId.replace(/[^a-zA-Z0-9_-]/g, "-")}`
}

function getFaviconUrl(url?: string) {
  if (!url) return null
  try {
    const host = new URL(url).hostname
    if (!host) return null
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`
  } catch {
    return null
  }
}

export function Citation({
  citationId,
  index,
  idPrefix,
  label,
  className,
}: CitationProps) {
  return (
    <a
      data-slot="citation-marker"
      href={`#${citationTargetId(idPrefix, citationId)}`}
      aria-label={label ?? `View citation ${index}`}
      className={cn(
        "mx-0.5 inline-flex min-w-4 -translate-y-0.5 items-center justify-center rounded-full bg-brand/12 px-1.5 py-0.5 text-[11px] font-medium leading-none text-brand no-underline outline-none transition-colors hover:bg-brand/20 focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      {index}
    </a>
  )
}

export function CitationFavicon({
  url,
  icon,
  className,
}: {
  url?: string
  icon?: React.ReactNode
  className?: string
}) {
  const [failed, setFailed] = React.useState(false)
  const src = icon || failed ? null : getFaviconUrl(url)

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-5 shrink-0 place-items-center text-muted-foreground [&>svg]:size-3.5",
        className
      )}
    >
      {icon ? (
        icon
      ) : src ? (
        <img
          src={src}
          alt=""
          width={16}
          height={16}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-4 rounded-sm object-contain"
        />
      ) : (
        <Globe2 className="size-3.5" />
      )}
    </span>
  )
}

export function CitationStack({
  citations,
  limit = 3,
  className,
}: CitationStackProps) {
  return (
    <span
      data-slot="citation-stack"
      aria-hidden="true"
      className={cn("flex -space-x-1.5", className)}
    >
      {citations.slice(0, limit).map((citation) => (
        <CitationFavicon
          key={citation.id}
          url={citation.url}
          icon={citation.icon}
          className="size-6 rounded-full border border-border bg-card ring-2 ring-background"
        />
      ))}
    </span>
  )
}

function CitationRow({
  citation,
  index,
  idPrefix,
  highlighted,
}: {
  citation: CitationItem
  index: number
  idPrefix: string
  highlighted: boolean
}) {
  const content = (
    <>
      <CitationFavicon url={citation.url} icon={citation.icon} />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="truncate text-sm font-medium text-foreground/85 transition-colors group-hover/citation:text-foreground">
          {citation.title}
        </span>
        {citation.domain ? (
          <span className="min-w-0 truncate text-xs text-muted-foreground/75">
            {citation.domain}
          </span>
        ) : null}
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        <span className="grid size-5 place-items-center rounded-full bg-muted text-[11px] font-medium tabular-nums text-muted-foreground">
          {index}
        </span>
        {citation.url ? (
          <ExternalLink className="size-3.5 text-muted-foreground/50 transition-colors group-hover/citation:text-foreground" />
        ) : null}
      </span>
    </>
  )

  const rowClass = cn(
    "group/citation flex scroll-my-3 items-center gap-2 rounded-lg px-2 py-1.5 outline-none transition-colors duration-200 hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring target:bg-brand/10",
    highlighted && "bg-brand/12 hover:bg-brand/15"
  )
  const id = citationTargetId(idPrefix, citation.id)

  return citation.url ? (
    <a
      id={id}
      href={citation.url}
      target="_blank"
      rel="noreferrer noopener"
      className={rowClass}
    >
      {content}
    </a>
  ) : (
    <div id={id} className={rowClass}>
      {content}
    </div>
  )
}

export function CitationList({
  citations,
  idPrefix,
  highlightedId,
  className,
}: CitationListProps) {
  const reduce = useReducedMotion() ?? false
  const baseId = React.useId()
  const resolvedPrefix =
    idPrefix ?? `citation-list-${baseId.replace(/:/g, "")}`

  return (
    <div data-slot="citation-list" className={cn("grid gap-0.5", className)}>
      <AnimatePresence mode="popLayout">
        {citations.map((citation, index) => (
          <motion.div
            layout="position"
            key={citation.id}
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -3 }}
            transition={
              reduce
                ? { duration: 0 }
                : {
                    opacity: { duration: 0.18, ease: EASE_OUT },
                    y: SPRING_LAYOUT,
                    layout: SPRING_LAYOUT,
                  }
            }
          >
            <CitationRow
              citation={citation}
              index={index + 1}
              idPrefix={resolvedPrefix}
              highlighted={citation.id === highlightedId}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function Citations({
  citations,
  title = "Sources",
  open,
  defaultOpen = false,
  onOpenChange,
  idPrefix,
  className,
}: CitationsProps) {
  const reduce = useReducedMotion() ?? false
  const baseId = React.useId()
  const contentId = `${baseId}-content`
  const resolvedPrefix = idPrefix ?? `citation-${baseId.replace(/:/g, "")}`
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen)
  const currentOpen = open ?? internalOpen
  const [collapsed, setCollapsed] = React.useState(!currentOpen)
  if (currentOpen && collapsed) setCollapsed(false)

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (open === undefined) setInternalOpen(next)
      onOpenChange?.(next)
    },
    [onOpenChange, open]
  )

  const [highlightedId, setHighlightedId] = React.useState<string>()
  const latest = React.useRef({ currentOpen, setOpen, citations, reduce })
  React.useLayoutEffect(() => {
    latest.current = { currentOpen, setOpen, citations, reduce }
  })

  React.useEffect(() => {
    const reveal = (hash: string) => {
      const now = latest.current
      const citation = now.citations.find(
        (item) => citationTargetId(resolvedPrefix, item.id) === hash
      )
      if (!citation) return false
      if (!now.currentOpen) now.setOpen(true)
      setHighlightedId(citation.id)
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({
          block: "nearest",
          behavior: now.reduce ? "auto" : "smooth",
        })
      }, 0)
      return true
    }

    const onHash = () =>
      reveal(decodeURIComponent(window.location.hash.slice(1)))
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href^='#']")
      if (!link) return
      if (
        reveal(decodeURIComponent(link.getAttribute("href")?.slice(1) ?? ""))
      ) {
        event.preventDefault()
      }
    }

    window.addEventListener("hashchange", onHash)
    document.addEventListener("click", onClick)
    return () => {
      window.removeEventListener("hashchange", onHash)
      document.removeEventListener("click", onClick)
    }
  }, [resolvedPrefix])

  return (
    <div data-slot="citations" className={cn("w-full text-sm", className)}>
      <button
        type="button"
        aria-expanded={currentOpen}
        aria-controls={contentId}
        onClick={() => setOpen(!currentOpen)}
        className="group -ml-1 flex min-h-8 cursor-pointer items-center gap-2 rounded-full px-1.5 text-left text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <BookOpenText className="size-4 text-brand" />
        <span className="font-medium">{title}</span>
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-foreground">
          {citations.length}
        </span>
        <motion.span
          aria-hidden="true"
          animate={{ rotate: currentOpen ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : SPRING_SWAP}
          className="text-muted-foreground/70"
        >
          <ChevronDown className="size-3.5" />
        </motion.span>
      </button>

      <motion.div
        id={contentId}
        aria-hidden={!currentOpen}
        initial={false}
        animate={
          reduce
            ? { opacity: currentOpen ? 1 : 0 }
            : {
                opacity: currentOpen ? 1 : 0,
                clipPath: currentOpen
                  ? "inset(0 0 0% 0)"
                  : "inset(0 0 100% 0)",
                y: currentOpen ? 0 : -4,
              }
        }
        transition={{
          duration: reduce ? 0 : currentOpen ? 0.22 : 0.14,
          ease: EASE_OUT,
        }}
        onAnimationComplete={() => {
          if (!currentOpen) setCollapsed(true)
        }}
        className="overflow-hidden"
        style={{
          height: collapsed ? 0 : "auto",
          pointerEvents: currentOpen ? undefined : "none",
          transformOrigin: "top",
        }}
      >
        <CitationList
          citations={citations}
          idPrefix={resolvedPrefix}
          highlightedId={highlightedId}
          className="mt-1.5 rounded-xl border border-border bg-card/70 p-1.5"
        />
      </motion.div>
    </div>
  )
}
