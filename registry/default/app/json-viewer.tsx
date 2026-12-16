"use client"

// Adapted from Arc UI (MIT License, https://uiarc.dev/components/json-viewer) — normalized for @composents

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react"
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from "react"
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useReducedMotion,
} from "motion/react"
import type { AnimationPlaybackControls, Transition } from "motion/react"
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Copy,
  Link2,
  Search,
  X,
} from "lucide-react"

import { cn } from "@/lib/utils"

const motionTokens = {
  duration: {
    instant: 0.1,
    fast: 0.15,
    exit: 0.14,
    standard: 0.2,
    considered: 0.36,
  },
  ease: { enter: [0.16, 1, 0.3, 1], standard: [0.22, 1, 0.36, 1] },
  spring: {
    snappy: { type: "spring", visualDuration: 0.2, bounce: 0 },
    smooth: { type: "spring", visualDuration: 0.3, bounce: 0 },
    morph: { type: "spring", visualDuration: 0.3, bounce: 0 },
  },
  stagger: { char: 0.016, line: 0.08, item: 0.035 },
  blur: { subtle: 2, soft: 4 },
} as const

const TOOL =
  "inline-grid shrink-0 cursor-pointer place-items-center text-muted-foreground transition-[color,background-color,opacity,scale] duration-150 outline-none enabled:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 enabled:active:scale-[.96] enabled:active:text-foreground disabled:cursor-default disabled:opacity-40 motion-reduce:scale-100! motion-reduce:transition-none"

const styles = {
  root: "grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-border bg-card text-card-foreground",
  toolbar: "flex items-center gap-0.5 border-b border-border p-1.5",
  search:
    "relative flex min-h-[34px] min-w-0 flex-1 cursor-text items-center gap-1 rounded-lg bg-muted pr-1 pl-2.5 focus-within:ring-2 focus-within:ring-ring/60",
  searchIcon: "shrink-0 text-muted-foreground",
  input:
    "h-[34px] min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
  matches: "inline-flex shrink-0 items-center",
  count:
    "min-w-[3.5ch] px-1 text-right text-xs text-muted-foreground tabular-nums",
  grow: "flex-1",
  divider: "mx-1 h-[18px] w-px bg-border",
  tool: `${TOOL} size-[34px] rounded-lg enabled:hover:bg-muted enabled:active:bg-muted`,
  searchTool: `${TOOL} size-[26px] rounded-md enabled:hover:bg-card enabled:active:bg-card`,
  tree: "relative max-h-[var(--json-max-height,420px)] overflow-auto overscroll-contain p-1.5 font-mono text-[13px] tracking-normal [--indent:16px] [font-variant-ligatures:none] [overflow-anchor:none] [scrollbar-width:thin] max-[420px]:[--indent:12px]",
  row: "group/row relative cursor-default rounded-lg outline-none [--row-bg:var(--card)] not-data-active:hover:[--row-bg:color-mix(in_oklab,var(--foreground)_4%,var(--card))] data-active:[--row-bg:var(--muted)] before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-px before:rounded-lg before:content-[''] not-data-active:hover:before:bg-[var(--row-bg)] focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset",
  highlight: "absolute inset-x-0 inset-y-px rounded-lg bg-muted",
  line: "relative flex h-[30px] min-w-0 items-center gap-1.5 pr-1.5 pl-[calc(4px+var(--level,0)*var(--indent))] whitespace-nowrap group-data-[kind=node]/row:cursor-pointer",
  chevron:
    "inline-grid size-3.5 shrink-0 place-items-center text-muted-foreground transition-[rotate,color] duration-200 data-open:rotate-90 group-hover/row:data-branch:text-foreground group-data-active/row:data-branch:text-foreground motion-reduce:transition-none",
  key: "max-w-[45%] shrink-0 overflow-hidden text-ellipsis text-foreground max-[420px]:max-w-[40%]",
  index: "shrink-0 text-muted-foreground tabular-nums",
  colon: "-ml-[5px] shrink-0 text-muted-foreground",
  summary: "inline-flex min-w-0 items-baseline gap-2 overflow-hidden",
  preview: "min-w-0 overflow-hidden text-ellipsis text-muted-foreground",
  countLabel: "shrink-0 font-sans text-xs text-muted-foreground tabular-nums",
  value:
    "min-w-0 overflow-hidden text-ellipsis text-muted-foreground data-[type=boolean]:text-amber-700 data-[type=number]:text-brand data-[type=number]:tabular-nums data-[type=string]:text-emerald-700 dark:data-[type=boolean]:text-amber-400 dark:data-[type=string]:text-emerald-400",
  mark: "rounded-[3px] bg-amber-500/25 text-inherit shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-amber-500)_25%,transparent)] transition-colors duration-150 data-current:bg-amber-500/50 motion-reduce:transition-none",
  more: "inline-flex cursor-pointer items-baseline gap-2.5 pl-5 font-sans text-sm",
  moreLabel: "font-medium text-foreground",
  muted: "text-xs text-muted-foreground tabular-nums",
  // Copy actions appear at the row's end over a soft fade, on hover or on the current row.
  actions:
    "pointer-events-none absolute inset-y-px right-0 flex items-center rounded-r-lg bg-[linear-gradient(to_right,transparent,var(--row-bg)_22px)] pr-px pl-6 opacity-0 transition-opacity duration-150 group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-data-active/row:pointer-events-auto group-data-active/row:opacity-100 motion-reduce:transition-none",
  action: `${TOOL} relative size-[26px] rounded-md enabled:hover:bg-foreground/8 data-[state=done]:text-emerald-600! data-[state=error]:text-destructive! dark:data-[state=done]:text-emerald-400!`,
  actionGlyph: "grid place-items-center",
  pathBar:
    "flex min-w-0 items-center gap-2.5 border-t border-border py-1.5 pr-1.5 pl-3.5",
  path: "min-w-0 flex-1 overflow-hidden font-mono text-xs text-ellipsis whitespace-nowrap text-muted-foreground",
  pathType: "shrink-0 text-xs text-muted-foreground max-[420px]:hidden",
  pathCopy: "size-[30px] rounded-lg",
  srOnly: "sr-only",
} as const

/**
 * Writes text to the clipboard. Uses the async Clipboard API and falls back to a hidden textarea with
 * document.execCommand("copy") when the API is missing or refused (sandboxed or cross-origin iframes, Safari
 * inside embedded previews, insecure contexts). Must be called from a user gesture. Rejects only when both fail.
 */
async function writeClipboard(text: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return
    }
  } catch {
    // Fall through to the legacy path below.
  }
  const active = document.activeElement as HTMLElement | null
  const selection = document.getSelection()
  const ranges = selection
    ? Array.from({ length: selection.rangeCount }, (_, index) =>
        selection.getRangeAt(index)
      )
    : []
  const area = document.createElement("textarea")
  area.value = text
  // Off screen but rendered (iOS will not select inside an invisible or pointer-less node), at the current scroll
  // position so nothing jumps, and 16px so iOS never zooms.
  area.style.cssText = `position:absolute;left:-9999px;top:${window.scrollY || document.documentElement.scrollTop}px;width:1px;height:1px;font-size:16px;border:0;padding:0;margin:0;`
  document.body.appendChild(area)
  // iOS Safari ignores select() on a textarea, so it gets a range selection over an editable node instead; while the
  // node is editable only for this instant, the keyboard never opens. Other browsers take select() as usual.
  area.contentEditable = "true"
  area.readOnly = false
  const range = document.createRange()
  range.selectNodeContents(area)
  selection?.removeAllRanges()
  selection?.addRange(range)
  area.select()
  area.setSelectionRange(0, text.length)
  area.contentEditable = "false"
  area.readOnly = true
  let ok = false
  try {
    ok = document.execCommand("copy")
  } catch {
    ok = false
  }
  area.remove()
  if (selection) {
    selection.removeAllRanges()
    ranges.forEach((range) => selection.addRange(range))
  }
  active?.focus?.({ preventScroll: true })
  if (!ok) throw new Error("Copy failed")
}

export type JsonValueType =
  "object" | "array" | "string" | "number" | "boolean" | "null" | "other"

export interface JsonViewerCopyDetail {
  kind: "value" | "path"
  path: string
  text: string
}

/**
 * A collapsible tree for JSON. Values are colored by type, branches unfold row by row, search highlights every match and
 * opens the branches that hold them, long arrays and objects load in pages, and each row can copy its value or path.
 * The tree follows the WAI-ARIA tree pattern: arrows move and open, Home and End jump, Enter toggles, and the modifier
 * key with C copies the focused value.
 */
export interface JsonViewerProps {
  data: unknown
  /** Name of the root in paths, as in `root.users[0].name`. Defaults to "root". */
  rootName?: string
  /** Levels open on first render when `defaultExpanded` is not set. Defaults to 1, which opens the root. */
  defaultExpandDepth?: number
  /** Paths of open branches. */
  expanded?: string[]
  defaultExpanded?: string[]
  onExpandedChange?: (paths: string[]) => void
  /** Show the search field. Defaults to true. */
  searchable?: boolean
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  /** Children shown per page in a long array or object. Defaults to 50. */
  pageSize?: number
  /** Show copy value and copy path actions. Defaults to true. */
  copyable?: boolean
  onCopy?: (detail: JsonViewerCopyDetail) => void
  /** Called when a row becomes the current one. */
  onSelect?: (detail: {
    path: string
    value: unknown
    type: JsonValueType
  }) => void
  /** Show the path of the current row under the tree. Defaults to true. */
  showPath?: boolean
  /** Height of the scrolling tree area. Defaults to 420px. */
  maxHeight?: number | string
  /** Accessible name of the tree. */
  label?: string
  className?: string
}

type Row = {
  id: string
  kind: "node" | "more"
  level: number
  name: string | number | null
  value: unknown
  type: JsonValueType
  count: number
  open: boolean
  parent: string | null
  posinset: number
  setsize: number
  /** For "more" rows: how many children are still hidden. */
  hidden?: number
}

const ROW = 30
const IDENT = /^[A-Za-z_$][\w$]*$/

function typeOf(value: unknown): JsonValueType {
  if (value === null) return "null"
  if (Array.isArray(value)) return "array"
  switch (typeof value) {
    case "object":
      return "object"
    case "string":
      return "string"
    case "number":
    case "bigint":
      return "number"
    case "boolean":
      return "boolean"
    default:
      return "other"
  }
}
const isBranch = (type: JsonValueType) => type === "object" || type === "array"
function entries(value: unknown): [string | number, unknown][] {
  if (Array.isArray(value)) return value.map((item, index) => [index, item])
  if (value && typeof value === "object")
    return Object.entries(value as Record<string, unknown>)
  return []
}
const childPath = (parent: string, key: string | number) =>
  typeof key === "number"
    ? `${parent}[${key}]`
    : IDENT.test(key)
      ? `${parent}.${key}`
      : `${parent}[${JSON.stringify(key)}]`
const within = (ancestor: string, id: string) =>
  id === ancestor ||
  id.startsWith(`${ancestor}.`) ||
  id.startsWith(`${ancestor}[`)

function primitiveText(value: unknown, type: JsonValueType) {
  if (type === "string") return value as string
  if (type === "null") return "null"
  return String(value)
}
function copyText(value: unknown, type: JsonValueType) {
  if (type === "string") return value as string
  if (isBranch(type)) return JSON.stringify(value, null, 2)
  return primitiveText(value, type)
}
const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`
const countLabel = (row: { type: JsonValueType; count: number }) =>
  row.type === "array"
    ? plural(row.count, "item", "items")
    : plural(row.count, "key", "keys")

/** Every container path, for expand all. */
function allBranches(data: unknown, rootName: string) {
  const out: string[] = []
  const visit = (value: unknown, id: string) => {
    if (!isBranch(typeOf(value))) return
    out.push(id)
    for (const [key, child] of entries(value)) visit(child, childPath(id, key))
  }
  visit(data, rootName)
  return out
}
function branchesToDepth(data: unknown, rootName: string, depth: number) {
  const out: string[] = []
  const visit = (value: unknown, id: string, level: number) => {
    if (level >= depth || !isBranch(typeOf(value))) return
    out.push(id)
    for (const [key, child] of entries(value))
      visit(child, childPath(id, key), level + 1)
  }
  visit(data, rootName, 0)
  return out
}

type SearchResult = {
  matches: string[]
  ancestors: Set<string>
  needed: Map<string, number>
}
/** Finds keys and primitive values that contain the query, the branches that hold them, and how far each page must reach. */
function searchJson(
  data: unknown,
  rootName: string,
  needle: string
): SearchResult {
  const matches: string[] = []
  const ancestors = new Set<string>()
  const needed = new Map<string, number>()
  const frames: [string, number][] = []
  const visit = (value: unknown, id: string, name: string | number | null) => {
    if (matches.length >= 2000) return
    const type = typeOf(value)
    const keyHit =
      typeof name === "string" && name.toLowerCase().includes(needle)
    const valueHit =
      !isBranch(type) &&
      primitiveText(value, type).toLowerCase().includes(needle)
    if (keyHit || valueHit) {
      matches.push(id)
      for (const [frame, index] of frames) {
        ancestors.add(frame)
        needed.set(frame, Math.max(needed.get(frame) ?? 0, index + 1))
      }
    }
    if (!isBranch(type)) return
    entries(value).forEach(([key, child], index) => {
      frames.push([id, index])
      visit(child, childPath(id, key), key)
      frames.pop()
    })
  }
  visit(data, rootName, null)
  return { matches, ancestors, needed }
}

function Highlight({
  text,
  needle,
  current,
}: {
  text: string
  needle: string
  current: boolean
}) {
  if (!needle) return <>{text}</>
  const lower = text.toLowerCase()
  const parts: ReactNode[] = []
  let from = 0,
    at = lower.indexOf(needle)
  while (at !== -1) {
    if (at > from) parts.push(text.slice(from, at))
    parts.push(
      <mark
        key={at}
        className={styles.mark}
        data-current={current || undefined}
      >
        {text.slice(at, at + needle.length)}
      </mark>
    )
    from = at + needle.length
    at = lower.indexOf(needle, from)
  }
  if (from < text.length) parts.push(text.slice(from))
  return <>{parts}</>
}

type CopyState = "idle" | "done" | "error"
/** Icon-only copy action. The glyph swaps in place, so the button never changes width. */
function CopyButton({
  label,
  icon,
  onCopy,
  reduced,
  className,
  focusable = false,
}: {
  label: string
  icon: ReactNode
  onCopy: () => Promise<void>
  reduced: boolean
  className?: string
  focusable?: boolean
}) {
  const [state, setState] = useState<CopyState>("idle")
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const run = async () => {
    window.clearTimeout(timer.current)
    try {
      await onCopy()
      setState("done")
    } catch {
      setState("error")
    }
    timer.current = window.setTimeout(() => setState("idle"), 1400)
  }
  const glyph =
    state === "done" ? (
      <svg
        width={14}
        height={14}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <motion.path
          d="M4 12l5 5L20 6"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: motionTokens.duration.standard,
            ease: [...motionTokens.ease.standard],
            delay: 0.04,
          }}
        />
      </svg>
    ) : state === "error" ? (
      <X size={14} strokeWidth={2} aria-hidden="true" />
    ) : (
      icon
    )
  return (
    <button
      type="button"
      tabIndex={focusable ? undefined : -1}
      className={cn(styles.action, className)}
      data-state={state}
      aria-label={
        state === "done" ? "Copied" : state === "error" ? "Copy failed" : label
      }
      title={label}
      onClick={(event) => {
        event.stopPropagation()
        void run()
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={state}
          className={styles.actionGlyph}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{
            opacity: 0,
            transition: {
              duration: reduced ? 0 : 0.1,
              ease: [...motionTokens.ease.standard],
            },
          }}
          transition={{
            duration: reduced ? 0 : 0.16,
            ease: [...motionTokens.ease.standard],
          }}
        >
          {glyph}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}

/* Scroll, row heights and the current-row highlight share one critically damped spring, so a highlight that moves while
 * the tree scrolls travels straight to its row instead of overshooting the viewport. */
const scrollSpring: Transition = motionTokens.spring.smooth

export const JsonViewer = forwardRef<HTMLDivElement, JsonViewerProps>(
  function JsonViewer(
    {
      data,
      rootName = "root",
      defaultExpandDepth = 1,
      expanded: expandedProp,
      defaultExpanded,
      onExpandedChange,
      searchable = true,
      query: queryProp,
      defaultQuery = "",
      onQueryChange,
      pageSize = 50,
      copyable = true,
      onCopy,
      onSelect,
      showPath = true,
      maxHeight = 420,
      label = "JSON",
      className,
    },
    ref
  ) {
    const reduced = !!useReducedMotion()
    const uid = useId()
    const treeRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)
    const rowRefs = useRef(new Map<string, HTMLDivElement>())

    /* Open branches. */
    const [expandedInternal, setExpandedInternal] = useState<string[]>(
      () =>
        defaultExpanded ?? branchesToDepth(data, rootName, defaultExpandDepth)
    )
    const expandedList = expandedProp ?? expandedInternal
    const base = useMemo(() => new Set(expandedList), [expandedList])
    const setExpanded = useCallback(
      (next: Set<string>) => {
        const list = [...next]
        if (expandedProp === undefined) setExpandedInternal(list)
        onExpandedChange?.(list)
      },
      [expandedProp, onExpandedChange]
    )

    /* Search. Branches holding a match open on their own; closing one while searching is remembered until the query changes. */
    const [queryInternal, setQueryInternal] = useState(defaultQuery)
    const query = queryProp ?? queryInternal
    const needle = query.trim().toLowerCase()
    const setQuery = (next: string) => {
      if (queryProp === undefined) setQueryInternal(next)
      onQueryChange?.(next)
    }
    const search = useMemo<SearchResult | null>(
      () => (needle ? searchJson(data, rootName, needle) : null),
      [data, needle, rootName]
    )
    const [closedWhileSearching, setClosedWhileSearching] = useState<{
      needle: string
      ids: Set<string>
    }>({ needle: "", ids: new Set() })
    const closed =
      closedWhileSearching.needle === needle ? closedWhileSearching.ids : null
    const [matchIndex, setMatchIndex] = useState(0)
    const matchCount = search?.matches.length ?? 0
    const matchSet = useMemo(() => new Set(search?.matches ?? []), [search])
    const currentMatch =
      search && matchCount
        ? search.matches[Math.min(matchIndex, matchCount - 1)]
        : null

    const isOpen = useCallback(
      (id: string) => {
        if (search && search.ancestors.has(id)) return !closed?.has(id)
        return base.has(id)
      },
      [base, closed, search]
    )

    /* Pages for long branches. */
    const [pages, setPages] = useState<Record<string, number>>({})
    const limitOf = useCallback(
      (id: string) =>
        Math.max((pages[id] ?? 1) * pageSize, search?.needed.get(id) ?? 0),
      [pageSize, pages, search]
    )

    /* The visible rows, flat. Each row unfolds its own height, so nested branches, pages, and expand all share one motion. */
    const rows = useMemo(() => {
      const out: Row[] = []
      const visit = (
        value: unknown,
        id: string,
        name: string | number | null,
        level: number,
        parent: string | null,
        posinset: number,
        setsize: number
      ) => {
        const type = typeOf(value)
        const list = isBranch(type) ? entries(value) : []
        const open = isBranch(type) && isOpen(id)
        out.push({
          id,
          kind: "node",
          level,
          name,
          value,
          type,
          count: list.length,
          open,
          parent,
          posinset,
          setsize,
        })
        if (!open) return
        const limit = limitOf(id)
        const shown = list.slice(0, limit)
        const more = list.length - shown.length
        const size = shown.length + (more > 0 ? 1 : 0)
        shown.forEach(([key, child], index) =>
          visit(child, childPath(id, key), key, level + 1, id, index + 1, size)
        )
        if (more > 0)
          out.push({
            id: `${id}::more`,
            kind: "more",
            level: level + 1,
            name: null,
            value: null,
            type: "other",
            count: 0,
            open: false,
            parent: id,
            posinset: size,
            setsize: size,
            hidden: more,
          })
      }
      visit(data, rootName, null, 1, null, 1, 1)
      return out
    }, [data, isOpen, limitOf, rootName])

    /* The current row. When it is folded away, the nearest visible branch that holds it takes over. */
    const [activeRaw, setActiveRaw] = useState(rootName)
    /** Keyboard moves land the highlight instantly; only pointer moves glide. */
    const [keyNav, setKeyNav] = useState(false)
    const active = useMemo(() => {
      if (rows.some((row) => row.id === activeRaw)) return activeRaw
      let best = rootName
      for (const row of rows)
        if (
          row.kind === "node" &&
          within(row.id, activeRaw) &&
          row.id.length > best.length
        )
          best = row.id
      return best
    }, [activeRaw, rootName, rows])
    const activeIndex = Math.max(
      0,
      rows.findIndex((row) => row.id === active)
    )
    /* The current row folded away and a branch above took over. The highlight lands there directly instead of flying from a row that is collapsing out of view. */
    const folded = active !== activeRaw
    const activeRow = rows[activeIndex]

    const onSelectRef = useRef(onSelect)
    useEffect(() => {
      onSelectRef.current = onSelect
    }, [onSelect])
    const lastReported = useRef<string | null>(null)
    useEffect(() => {
      if (
        !activeRow ||
        activeRow.kind !== "node" ||
        lastReported.current === activeRow.id
      )
        return
      lastReported.current = activeRow.id
      onSelectRef.current?.({
        path: activeRow.id,
        value: activeRow.value,
        type: activeRow.type,
      })
    }, [activeRow])

    /* Scrolling keeps the current row in view, springing to where it will sit once rows finish unfolding. */
    const scrollFlight = useRef<AnimationPlaybackControls | null>(null)
    const reveal = useCallback(
      (index: number, center: boolean) => {
        const tree = treeRef.current
        if (!tree) return
        const top = index * ROW,
          bottom = top + ROW,
          view = tree.clientHeight,
          now = tree.scrollTop
        let target = now
        if (center) target = top - view / 2 + ROW / 2
        else if (top < now + 4) target = top - 4
        else if (bottom > now + view - 4) target = bottom - view + 4
        target = Math.max(0, target)
        if (Math.abs(target - now) < 1) return
        scrollFlight.current?.stop()
        if (reduced) {
          tree.scrollTop = target
          return
        }
        scrollFlight.current = animate(now, target, {
          ...scrollSpring,
          onUpdate: (value) => {
            tree.scrollTop = value
          },
        })
      },
      [reduced]
    )
    useEffect(() => () => scrollFlight.current?.stop(), [])

    const pendingFocus = useRef(false)
    const pendingReveal = useRef<"nearest" | "center" | null>(null)
    /* Bumped on every navigation, so moving to the row that is already current still focuses and reveals it. */
    const [navigation, setNavigation] = useState(0)
    useEffect(() => {
      if (pendingFocus.current) {
        pendingFocus.current = false
        rowRefs.current.get(active)?.focus({ preventScroll: true })
      }
      if (pendingReveal.current) {
        reveal(activeIndex, pendingReveal.current === "center")
        pendingReveal.current = null
      }
    }, [active, activeIndex, reveal, navigation])

    const moveTo = (
      id: string,
      focus = true,
      how: "nearest" | "center" = "nearest"
    ) => {
      pendingFocus.current = focus
      pendingReveal.current = how
      setActiveRaw(id)
      setNavigation((count) => count + 1)
    }

    const toggle = (id: string, next?: boolean) => {
      const open = isOpen(id)
      const want = next ?? !open
      if (want === open) return
      if (search?.ancestors.has(id)) {
        const ids = new Set(closed ?? [])
        if (want) ids.delete(id)
        else ids.add(id)
        setClosedWhileSearching({ needle, ids })
        if (want && !base.has(id)) setExpanded(new Set(base).add(id))
        return
      }
      const nextSet = new Set(base)
      if (want) nextSet.add(id)
      else nextSet.delete(id)
      setExpanded(nextSet)
    }

    const expandAll = () => {
      setExpanded(new Set(allBranches(data, rootName)))
      setClosedWhileSearching({ needle, ids: new Set() })
      // Branches above the current row unfold and push it down; follow it to where it settles.
      moveTo(active, false, "nearest")
    }
    const collapseAll = () => {
      const rootOpen = isBranch(typeOf(data)) ? [rootName] : []
      setExpanded(new Set(rootOpen))
      setClosedWhileSearching({
        needle,
        ids: new Set(
          [...(search?.ancestors ?? [])].filter((id) => id !== rootName)
        ),
      })
      setPages({})
      moveTo(rootName, false, "nearest")
    }
    const showMore = (parent: string) =>
      setPages((current) => ({
        ...current,
        [parent]: Math.ceil(limitOf(parent) / pageSize) + 1,
      }))

    /* Copy. */
    const [announcement, setAnnouncement] = useState("")
    const copy = async (row: Row, kind: "value" | "path") => {
      const text = kind === "path" ? row.id : copyText(row.value, row.type)
      try {
        await writeClipboard(text)
        setAnnouncement(
          `Copied ${kind === "path" ? "path" : "value of"} ${row.id}`
        )
        onCopy?.({ kind, path: row.id, text })
      } catch (error) {
        setAnnouncement("Copy failed")
        throw error
      }
    }

    /* Search navigation. */
    const stepMatch = (step: number) => {
      if (!search || !matchCount) return
      const next =
        (((Math.min(matchIndex, matchCount - 1) + step) % matchCount) +
          matchCount) %
        matchCount
      setMatchIndex(next)
      moveTo(search.matches[next]!, false, "center")
    }
    const onQuery = (next: string) => {
      setQuery(next)
      setMatchIndex(0)
      const trimmed = next.trim().toLowerCase()
      if (trimmed) {
        const first = searchJson(data, rootName, trimmed).matches[0]
        if (first) moveTo(first, false, "center")
      } else if (needle) {
        // Clearing folds the branches search opened. Aim the scroll at where the current row settles, so it stays in view.
        moveTo(activeRaw, false, "nearest")
      }
    }

    const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault()
        setKeyNav(true)
        stepMatch(event.shiftKey ? -1 : 1)
      } else if (event.key === "Escape" && query) {
        event.preventDefault()
        event.stopPropagation()
        onQuery("")
      } else if (event.key === "ArrowDown" && !event.altKey) {
        event.preventDefault()
        moveTo(active, true)
      }
    }

    const onTreeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!keyNav) setKeyNav(true)
      const row = rows[activeIndex]
      if (!row || event.altKey) return
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === "c") {
        if (row.kind === "node" && !window.getSelection()?.toString()) {
          event.preventDefault()
          void copy(row, event.shiftKey ? "path" : "value").catch(() => {})
        }
        return
      }
      if (mod) return
      const go = (index: number) => {
        event.preventDefault()
        const target = rows[Math.max(0, Math.min(rows.length - 1, index))]
        if (target) moveTo(target.id)
      }
      switch (event.key) {
        case "ArrowDown":
          go(activeIndex + 1)
          break
        case "ArrowUp":
          go(activeIndex - 1)
          break
        case "Home":
          go(0)
          break
        case "End":
          go(rows.length - 1)
          break
        case "ArrowRight":
          event.preventDefault()
          if (row.kind === "node" && isBranch(row.type)) {
            if (!row.open) toggle(row.id, true)
            else if (row.count) go(activeIndex + 1)
          }
          break
        case "ArrowLeft":
          event.preventDefault()
          if (row.kind === "node" && row.open) toggle(row.id, false)
          else if (row.parent) moveTo(row.parent)
          break
        case "Enter":
        case " ":
          event.preventDefault()
          if (row.kind === "more") showMore(row.parent!)
          else if (isBranch(row.type)) toggle(row.id)
          break
        case "/":
          if (searchable) {
            event.preventDefault()
            searchRef.current?.focus()
            searchRef.current?.select()
          }
          break
        default:
      }
    }

    const heightStyle = {
      "--json-max-height":
        typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
    } as CSSProperties
    const bulk = rows.length > 400
    const rowTransition: Transition =
      reduced || bulk
        ? { duration: 0 }
        : {
            height: motionTokens.spring.smooth,
            opacity: {
              duration: motionTokens.duration.fast,
              ease: [...motionTokens.ease.standard],
            },
          }

    const describe = (row: Row) => {
      const name = row.name === null ? rootName : String(row.name)
      if (row.kind === "more")
        return `Show ${Math.min(pageSize, row.hidden ?? 0)} more, ${row.hidden} hidden`
      return isBranch(row.type)
        ? `${name}, ${row.type}, ${countLabel(row)}`
        : `${name}: ${primitiveText(row.value, row.type)}`
    }

    return (
      <div ref={ref} className={cn(styles.root, className)} style={heightStyle}>
        {searchable || rows.length > 1 ? (
          <div className={styles.toolbar}>
            {searchable ? (
              <label className={styles.search}>
                <Search
                  size={15}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className={styles.searchIcon}
                />
                <input
                  ref={searchRef}
                  type="search"
                  className={styles.input}
                  value={query}
                  placeholder="Search keys and values"
                  aria-label="Search JSON"
                  aria-controls={`${uid}-tree`}
                  onChange={(event) => onQuery(event.target.value)}
                  onKeyDown={onSearchKeyDown}
                  spellCheck={false}
                  autoComplete="off"
                />
                <AnimatePresence initial={false}>
                  {needle ? (
                    <motion.span
                      key="matches"
                      className={styles.matches}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, x: 6 }}
                      transition={{
                        duration: motionTokens.duration.fast,
                        ease: [...motionTokens.ease.enter],
                      }}
                    >
                      <span className={styles.count} aria-live="polite">
                        {matchCount
                          ? `${Math.min(matchIndex, matchCount - 1) + 1}/${matchCount}`
                          : "0/0"}
                      </span>
                      <button
                        type="button"
                        className={styles.searchTool}
                        aria-label="Previous match"
                        disabled={!matchCount}
                        onClick={() => stepMatch(-1)}
                      >
                        <ChevronUp
                          size={15}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        className={styles.searchTool}
                        aria-label="Next match"
                        disabled={!matchCount}
                        onClick={() => stepMatch(1)}
                      >
                        <ChevronDown
                          size={15}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </button>
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </label>
            ) : (
              <span className={styles.grow} />
            )}
            <span className={styles.divider} aria-hidden="true" />
            <button
              type="button"
              className={styles.tool}
              aria-label="Expand all"
              title="Expand all"
              onClick={expandAll}
            >
              <ChevronsUpDown size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.tool}
              aria-label="Collapse all"
              title="Collapse all"
              onClick={collapseAll}
            >
              <ChevronsDownUp size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <LayoutGroup id={uid}>
          <motion.div
            ref={treeRef}
            layoutScroll
            id={`${uid}-tree`}
            role="tree"
            aria-label={label}
            className={styles.tree}
            onKeyDown={onTreeKeyDown}
          >
            <AnimatePresence initial={false}>
              {rows.map((row) => {
                const isActive = row.id === active
                const branch = isBranch(row.type)
                const matched =
                  !!search && row.kind === "node" && matchSet.has(row.id)
                const isCurrentMatch = row.id === currentMatch
                const mark = matched ? needle : ""
                return (
                  <motion.div
                    key={row.id}
                    ref={(node: HTMLDivElement | null) => {
                      if (node) rowRefs.current.set(row.id, node)
                      else rowRefs.current.delete(row.id)
                    }}
                    role="treeitem"
                    tabIndex={isActive ? 0 : -1}
                    aria-level={row.level}
                    aria-posinset={row.posinset}
                    aria-setsize={row.setsize}
                    aria-expanded={
                      row.kind === "node" && branch ? row.open : undefined
                    }
                    aria-selected={isActive}
                    aria-label={describe(row)}
                    className={styles.row}
                    data-kind={row.kind}
                    data-active={isActive || undefined}
                    style={{ "--level": row.level - 1 } as CSSProperties}
                    initial={{ height: 0, opacity: 0, overflow: "hidden" }}
                    animate={{
                      height: ROW,
                      opacity: 1,
                      transitionEnd: { overflow: "visible" },
                    }}
                    exit={{ height: 0, opacity: 0, overflow: "hidden" }}
                    transition={rowTransition}
                    onFocus={(event) => {
                      if (
                        event.target === event.currentTarget &&
                        row.id !== active
                      )
                        setActiveRaw(row.id)
                    }}
                    onPointerDown={() => {
                      if (keyNav) setKeyNav(false)
                    }}
                    onClick={() => {
                      if (row.kind === "more") {
                        showMore(row.parent!)
                        moveTo(row.id)
                        return
                      }
                      if (branch) toggle(row.id)
                      moveTo(row.id)
                    }}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="json-active"
                        className={styles.highlight}
                        transition={
                          reduced || folded || keyNav
                            ? { duration: 0 }
                            : scrollSpring
                        }
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className={styles.line}>
                      {row.kind === "more" ? (
                        <span className={styles.more}>
                          <span className={styles.moreLabel}>
                            Show {Math.min(pageSize, row.hidden ?? 0)} more
                          </span>
                          <span className={styles.muted}>
                            {row.hidden} hidden
                          </span>
                        </span>
                      ) : (
                        <>
                          <span
                            className={styles.chevron}
                            data-open={row.open || undefined}
                            data-branch={branch || undefined}
                            aria-hidden="true"
                          >
                            {branch ? (
                              <ChevronRight size={14} strokeWidth={1.75} />
                            ) : null}
                          </span>
                          <span
                            className={
                              typeof row.name === "number"
                                ? styles.index
                                : styles.key
                            }
                          >
                            {row.name === null ? (
                              rootName
                            ) : typeof row.name === "number" ? (
                              row.name
                            ) : (
                              <Highlight
                                text={row.name}
                                needle={mark}
                                current={isCurrentMatch}
                              />
                            )}
                          </span>
                          <span className={styles.colon} aria-hidden="true">
                            {row.name === null && branch ? "" : ":"}
                          </span>
                          {branch ? (
                            <span className={styles.summary}>
                              {!row.open ? (
                                <span className={styles.preview}>
                                  {row.type === "array"
                                    ? "[…]"
                                    : `{ ${entries(row.value)
                                        .slice(0, 3)
                                        .map(([key]) => key)
                                        .join(
                                          ", "
                                        )}${row.count > 3 ? ", …" : ""} }`}
                                </span>
                              ) : null}
                              <span className={styles.countLabel}>
                                {countLabel(row)}
                              </span>
                            </span>
                          ) : (
                            <span
                              className={styles.value}
                              data-type={row.type}
                              title={
                                row.type === "string" &&
                                (row.value as string).length > 40
                                  ? (row.value as string)
                                  : undefined
                              }
                            >
                              {row.type === "string" ? (
                                <>
                                  &quot;
                                  <Highlight
                                    text={row.value as string}
                                    needle={mark}
                                    current={isCurrentMatch}
                                  />
                                  &quot;
                                </>
                              ) : (
                                <Highlight
                                  text={primitiveText(row.value, row.type)}
                                  needle={mark}
                                  current={isCurrentMatch}
                                />
                              )}
                            </span>
                          )}
                          {copyable ? (
                            <span className={styles.actions}>
                              <CopyButton
                                label="Copy value"
                                icon={
                                  <Copy
                                    size={14}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                }
                                reduced={reduced}
                                onCopy={() => copy(row, "value")}
                              />
                              <CopyButton
                                label="Copy path"
                                icon={
                                  <Link2
                                    size={14}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                }
                                reduced={reduced}
                                onCopy={() => copy(row, "path")}
                              />
                            </span>
                          ) : null}
                        </>
                      )}
                    </span>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>

        {showPath && activeRow ? (
          <div className={styles.pathBar}>
            <code
              className={styles.path}
              title={
                activeRow.kind === "node"
                  ? activeRow.id
                  : (activeRow.parent ?? "")
              }
            >
              {activeRow.kind === "node" ? activeRow.id : activeRow.parent}
            </code>
            <span className={styles.pathType}>
              {activeRow.kind === "node"
                ? isBranch(activeRow.type)
                  ? `${activeRow.type}, ${countLabel(activeRow)}`
                  : activeRow.type
                : "page"}
            </span>
            {copyable && activeRow.kind === "node" ? (
              <CopyButton
                key={activeRow.id}
                focusable
                className={styles.pathCopy}
                label="Copy path"
                icon={<Copy size={14} strokeWidth={1.75} aria-hidden="true" />}
                reduced={reduced}
                onCopy={() => copy(activeRow, "path")}
              />
            ) : null}
          </div>
        ) : null}
        <span className={styles.srOnly} role="status">
          {announcement}
        </span>
      </div>
    )
  }
)
