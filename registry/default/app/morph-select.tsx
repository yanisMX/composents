"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react"
import { Check, ChevronDown, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface MorphSelectOption {
  value: string
  label: string
  /** A 20px mark shown before the label, in the list and in the trigger. */
  icon?: React.ReactNode
  /** Short trailing detail such as an offset or a count. Rendered with tabular numerals. */
  meta?: string
  /** Extra words that match this option when searching. */
  keywords?: string
  disabled?: boolean
}

/** A labelled run of options. */
export interface MorphSelectGroup {
  label: string
  options: MorphSelectOption[]
}

export type MorphSelectItem = MorphSelectOption | MorphSelectGroup

/**
 * A select whose trigger morphs directly into the options surface: opening grows the pill into
 * the listbox panel, a highlight glides between options, and the chosen option lifts into the
 * trigger while the trigger springs to its new width. Supports groups, search, type-ahead, and
 * full ARIA combobox/listbox keyboard navigation.
 */
export interface MorphSelectProps {
  /** Visible label, also the accessible name of the trigger and the list. */
  label?: string
  /** Keeps the label for assistive technology only. */
  hideLabel?: boolean
  items: MorphSelectItem[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string, option: MorphSelectOption) => void
  placeholder?: string
  /** Shows a search field in place of the trigger when open. "auto" turns it on above eight options. */
  searchable?: boolean | "auto"
  searchPlaceholder?: string
  /** Width of the open surface in px. It never gets narrower than the trigger. Defaults to 272. */
  panelWidth?: number
  /** Tallest the option list gets before it scrolls, in px. Defaults to 296. */
  maxListHeight?: number
  /** Which edge of the trigger stays put while the surface grows. */
  align?: "start" | "end"
  /** Adds a hidden input for native form submission. */
  name?: string
  disabled?: boolean
  className?: string
}

type Section = {
  key: string
  label?: string
  options: MorphSelectOption[]
}

type ChangeState = {
  key: number
  value: string | null
  dir: number
  fly: { x: number; y: number } | null
}

type Bezier = [number, number, number, number]
const ENTER_EASE: Bezier = [0.16, 1, 0.3, 1]
const STANDARD_EASE: Bezier = [0.2, 0, 0, 1]
const DURATION_INSTANT = 0.1
const DURATION_FAST = 0.15
const BLUR_SUBTLE = 2

function physicalSpring(visualDuration: number, bounce: number): Transition {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return {
    type: "spring",
    stiffness: root * root,
    damping: 2 * (1 - bounce) * root,
    mass: 1,
  }
}

const GROW = physicalSpring(0.28, 0)
const SHRINK = physicalSpring(0.24, 0)
const GLIDE = physicalSpring(0.18, 0)
const WIDTH = physicalSpring(0.26, 0)
const NARROW = physicalSpring(0.26, 0)
const FLY = physicalSpring(0.22, 0)

const OPEN_RADIUS = 22
const TYPEAHEAD_RESET = 600
const PAGE = 8

const subscribe = () => () => {}

function useReducedFlag() {
  const hydrated = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  const prefersReduced = useReducedMotion()
  return !!prefersReduced && hydrated
}

const isGroup = (item: MorphSelectItem): item is MorphSelectGroup =>
  "options" in item

function normalizeItems(items: MorphSelectItem[]): Section[] {
  const out: Section[] = []
  items.forEach((item, index) => {
    if (isGroup(item)) {
      out.push({ key: `group-${index}`, label: item.label, options: item.options })
      return
    }
    const last = out[out.length - 1]
    if (last && !last.label) last.options.push(item)
    else out.push({ key: `loose-${index}`, options: [item] })
  })
  return out
}

function matchesOption(option: MorphSelectOption, needle: string) {
  return `${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`
    .toLowerCase()
    .includes(needle)
}

const valueVariants: Variants = {
  enter: (change: ChangeState) =>
    change.fly
      ? { opacity: 1, x: change.fly.x, y: change.fly.y, filter: "blur(0px)" }
      : {
          opacity: 0,
          x: 0,
          y: `${change.dir * 0.4}em`,
          filter: `blur(${BLUR_SUBTLE}px)`,
        },
  rest: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" },
  exit: (change: ChangeState) => ({
    opacity: 0,
    x: 0,
    y: change.fly ? "-0.3em" : `${change.dir * -0.45}em`,
    filter: `blur(${BLUR_SUBTLE}px)`,
    transition: { duration: DURATION_INSTANT, ease: STANDARD_EASE },
  }),
}

const valueFadeVariants: Variants = {
  enter: { opacity: 0 },
  rest: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, transition: { duration: DURATION_INSTANT } },
}

function triggerWidth(node: HTMLElement) {
  const exact = node.getBoundingClientRect().width
  const rounded = node.offsetWidth
  return Math.abs(exact - rounded) <= 0.5 ? Math.ceil(exact - 0.01) : rounded + 1
}

export function MorphSelect({
  label = "Select",
  hideLabel = false,
  items,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = "Select",
  searchable = "auto",
  searchPlaceholder,
  panelWidth = 272,
  maxListHeight = 296,
  align = "start",
  name,
  disabled = false,
  className,
}: MorphSelectProps) {
  const reduced = useReducedFlag()
  const uid = React.useId()
  const labelId = `${uid}-label`
  const listId = `${uid}-list`
  const optionId = (index: number) => `${uid}-option-${index}`

  const rootRef = React.useRef<HTMLDivElement>(null)
  const measureRef = React.useRef<HTMLSpanElement>(null)
  const listFaceRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const slotRef = React.useRef<HTMLSpanElement>(null)
  const optionRefs = React.useRef(new Map<string, HTMLElement>())

  const sections = React.useMemo(() => normalizeItems(items), [items])
  const all = React.useMemo(
    () => sections.flatMap((section) => section.options),
    [sections]
  )
  const indexOf = React.useMemo(
    () => new Map(all.map((option, index) => [option.value, index])),
    [all]
  )
  const canSearch = searchable === "auto" ? all.length > 8 : searchable

  const [inner, setInner] = React.useState<string | null>(defaultValue)
  const selected = value !== undefined ? value : inner
  const selectedOption =
    selected === null
      ? undefined
      : all.find((option) => option.value === selected)

  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [active, setActive] = React.useState<string | null>(null)
  const [change, setChange] = React.useState<ChangeState>({
    key: 0,
    value: null,
    dir: 1,
    fly: null,
  })

  const needle = query.trim().toLowerCase()
  const visibleSections = React.useMemo(
    () =>
      needle
        ? sections
            .map((section) => ({
              ...section,
              options: section.options.filter((option) =>
                matchesOption(option, needle)
              ),
            }))
            .filter((section) => section.options.length)
        : sections,
    [needle, sections]
  )
  const enabled = React.useMemo(
    () =>
      visibleSections
        .flatMap((section) => section.options)
        .filter((option) => !option.disabled),
    [visibleSections]
  )
  const current =
    active !== null && enabled.some((option) => option.value === active)
      ? active
      : (enabled[0]?.value ?? null)
  const resultCount = visibleSections.reduce(
    (sum, section) => sum + section.options.length,
    0
  )

  const anchorW = useMotionValue<number | string>("auto")
  const shapeW = useMotionValue<number | string>("100%")
  const shapeH = useMotionValue<number | string>("100%")
  const radius = useMotionValue(22)
  const sizes = React.useRef({ trigger: 0, lid: 0, listW: 0, listH: 0 })
  const live = React.useRef({ open: false, reduced: false, measured: false })

  React.useLayoutEffect(() => {
    live.current.reduced = reduced
  }, [reduced])

  const place = React.useCallback(
    (animated: boolean) => {
      const { trigger, lid, listW, listH } = sizes.current
      if (!trigger || !lid) return
      const isOpen = live.current.open
      const next = isOpen
        ? { w: Math.max(trigger, listW), h: lid + listH, r: OPEN_RADIUS }
        : { w: trigger, h: lid, r: lid / 2 }
      if (!animated || live.current.reduced || !live.current.measured) {
        anchorW.jump(trigger)
        shapeW.jump(next.w)
        shapeH.jump(next.h)
        radius.jump(next.r)
        live.current.measured = true
        return
      }
      const lastW =
        typeof shapeW.get() === "number" ? (shapeW.get() as number) : next.w
      const lastH =
        typeof shapeH.get() === "number" ? (shapeH.get() as number) : next.h
      const lastAnchor =
        typeof anchorW.get() === "number" ? (anchorW.get() as number) : trigger
      const transition = next.w * next.h >= lastW * lastH ? GROW : SHRINK
      animate(anchorW, trigger, trigger < lastAnchor ? NARROW : WIDTH)
      animate(
        shapeW,
        next.w,
        isOpen ? transition : next.w < lastW ? NARROW : WIDTH
      )
      animate(shapeH, next.h, transition)
      animate(radius, next.r, transition)
    },
    [anchorW, radius, shapeH, shapeW]
  )

  React.useLayoutEffect(() => {
    const measure = measureRef.current
    const face = listFaceRef.current
    const root = rootRef.current
    if (!measure || !face || !root) return
    const read = () => {
      const previous = sizes.current
      const tw = triggerWidth(measure)
      root.style.setProperty("--ms-trigger-w", `${tw}px`)
      const next = {
        trigger: tw,
        lid: measure.offsetHeight,
        listW: face.offsetWidth,
        listH: face.offsetHeight,
      }
      const changed =
        next.trigger !== previous.trigger ||
        next.lid !== previous.lid ||
        (live.current.open &&
          (next.listW !== previous.listW || next.listH !== previous.listH))
      sizes.current = next
      if (changed) place(live.current.measured)
    }
    read()
    root.dataset.ready = ""
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(read)
    observer.observe(measure)
    observer.observe(face)
    return () => observer.disconnect()
  }, [place])

  React.useLayoutEffect(() => {
    if (live.current.open === open) return
    live.current.open = open
    const face = listFaceRef.current
    const measure = measureRef.current
    if (face && measure) {
      const tw = triggerWidth(measure)
      rootRef.current?.style.setProperty("--ms-trigger-w", `${tw}px`)
      sizes.current = {
        trigger: tw,
        lid: measure.offsetHeight,
        listW: face.offsetWidth,
        listH: face.offsetHeight,
      }
    }
    place(true)
  }, [open, place])

  const hy = useMotionValue(0)
  const hh = useMotionValue(0)
  const ho = useMotionValue(0)
  const scrollIntent = React.useRef(false)
  const jumpHighlight = React.useRef(false)

  React.useLayoutEffect(() => {
    const node =
      open && current !== null ? optionRefs.current.get(current) : undefined
    if (!node) {
      animate(ho, 0, {
        duration: reduced || !open ? 0 : DURATION_INSTANT,
        ease: STANDARD_EASE,
      })
      return
    }
    const top = node.offsetTop
    const height = node.offsetHeight
    const jump = jumpHighlight.current
    jumpHighlight.current = false
    if (ho.get() < 0.05 || reduced || jump) {
      hy.jump(top)
      hh.jump(height)
    } else {
      animate(hy, top, GLIDE)
      animate(hh, height, GLIDE)
    }
    animate(ho, 1, {
      duration: reduced ? 0 : DURATION_INSTANT,
      ease: ENTER_EASE,
    })
    const scroller = scrollRef.current
    if (scroller && scrollIntent.current) {
      scrollIntent.current = false
      const pad = 6
      if (top < scroller.scrollTop + pad) scroller.scrollTop = top - pad
      else if (top + height > scroller.scrollTop + scroller.clientHeight - pad) {
        scroller.scrollTop = top + height - scroller.clientHeight + pad
      }
    }
  }, [current, hh, ho, hy, open, reduced, visibleSections])

  const pendingFocus = React.useRef<"trigger" | "input" | null>(null)
  React.useLayoutEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    if (target === "input") inputRef.current?.focus({ preventScroll: true })
    if (target === "trigger") triggerRef.current?.focus({ preventScroll: true })
  }, [open])

  const typeahead = React.useRef({ buffer: "", at: 0 })
  const suppressClick = React.useRef(false)
  const [announcement, setAnnouncement] = React.useState("")

  const openList = (focus?: string | null, seed = "") => {
    if (disabled || open) return
    setQuery(seed)
    setActive(focus !== undefined ? focus : selected)
    scrollIntent.current = true
    pendingFocus.current = canSearch ? "input" : "trigger"
    setAnnouncement("")
    setOpen(true)
  }

  const close = React.useCallback((restoreFocus: boolean) => {
    typeahead.current.buffer = ""
    if (restoreFocus) pendingFocus.current = "trigger"
    setOpen(false)
  }, [])

  const commit = (
    option: MorphSelectOption | undefined,
    source?: HTMLElement | null
  ) => {
    if (!option || option.disabled) return
    if (option.value !== selected) {
      let fly: ChangeState["fly"] = null
      const slot = slotRef.current
      const part = source?.querySelector<HTMLElement>("[data-part='value']")
      if (!reduced && part && slot) {
        const from = part.getBoundingClientRect()
        const to = slot.getBoundingClientRect()
        fly = {
          x: from.left - to.left,
          y: from.top + from.height / 2 - (to.top + to.height / 2),
        }
      }
      const from = selected === null ? -1 : (indexOf.get(selected) ?? -1)
      const to = indexOf.get(option.value) ?? 0
      setChange((last) => ({
        key: last.key + 1,
        value: option.value,
        dir: from < 0 ? 1 : Math.sign(to - from) || 1,
        fly,
      }))
      if (value === undefined) setInner(option.value)
      onValueChange?.(option.value, option)
    }
    close(true)
  }

  const typeTo = (char: string) => {
    const now = performance.now()
    const state = typeahead.current
    state.buffer = now - state.at > TYPEAHEAD_RESET ? char : state.buffer + char
    state.at = now
    const buffer = state.buffer.toLowerCase()
    const repeated = buffer.split("").every((letter) => letter === buffer[0])
    const search = repeated ? buffer[0]! : buffer
    const pool = all.filter((option) => !option.disabled)
    const from = open ? current : selected
    const at = pool.findIndex((option) => option.value === from)
    const offset = repeated || buffer.length === 1 ? 1 : 0
    const ordered = [...pool.slice(at + offset), ...pool.slice(0, at + offset)]
    return ordered.find((option) =>
      option.label.toLowerCase().startsWith(search)
    )
  }

  const move = (to: string | null | undefined) => {
    if (to === undefined || to === null) return
    scrollIntent.current = true
    if (to !== current) jumpHighlight.current = true
    setActive(to)
  }

  const onKey = (
    event: React.KeyboardEvent<HTMLElement>,
    fromInput: boolean
  ) => {
    const { key } = event
    if (key === " " && !fromInput) suppressClick.current = true
    const printable =
      key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey
    const typing =
      performance.now() - typeahead.current.at < TYPEAHEAD_RESET &&
      typeahead.current.buffer.length > 0

    if (!open) {
      if (
        key === "ArrowDown" ||
        key === "ArrowUp" ||
        key === "Enter" ||
        (key === " " && !typing)
      ) {
        event.preventDefault()
        openList()
        return
      }
      if (key === "Home" || key === "End") {
        event.preventDefault()
        const pool = all.filter((option) => !option.disabled)
        openList(
          (key === "Home" ? pool[0] : pool[pool.length - 1])?.value ?? null
        )
        return
      }
      if (printable) {
        event.preventDefault()
        if (canSearch) openList(undefined, key)
        else {
          const hit = typeTo(key)
          openList(hit?.value ?? selected)
        }
      }
      return
    }

    const at = enabled.findIndex((option) => option.value === current)
    const caretKeys = fromInput && query.length > 0
    switch (key) {
      case "ArrowDown":
        event.preventDefault()
        move(enabled[Math.min(enabled.length - 1, at + 1)]?.value)
        return
      case "ArrowUp":
        event.preventDefault()
        if (event.altKey) {
          commit(enabled[at], optionRefs.current.get(current ?? ""))
          return
        }
        move(enabled[Math.max(0, at - 1)]?.value)
        return
      case "PageDown":
        event.preventDefault()
        move(enabled[Math.min(enabled.length - 1, at + PAGE)]?.value)
        return
      case "PageUp":
        event.preventDefault()
        move(enabled[Math.max(0, at - PAGE)]?.value)
        return
      case "Home":
        if (caretKeys) return
        event.preventDefault()
        move(enabled[0]?.value)
        return
      case "End":
        if (caretKeys) return
        event.preventDefault()
        move(enabled[enabled.length - 1]?.value)
        return
      case "Enter":
        event.preventDefault()
        commit(enabled[at], optionRefs.current.get(current ?? ""))
        return
      case "Escape":
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      case "Tab":
        close(false)
        return
    }
    if (fromInput) return
    if (key === " " && !typing) {
      event.preventDefault()
      commit(enabled[at], optionRefs.current.get(current ?? ""))
      return
    }
    if (printable) {
      event.preventDefault()
      move(typeTo(key)?.value)
    }
  }

  React.useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false)
    }
    document.addEventListener("pointerdown", down)
    return () => document.removeEventListener("pointerdown", down)
  }, [close, open])

  const onBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null
    if (open && next && !event.currentTarget.contains(next)) close(false)
  }

  const onQuery = (next: string) => {
    setQuery(next)
    jumpHighlight.current = true
    setActive(null)
    scrollIntent.current = true
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    const text = next.trim().toLowerCase()
    const count = text
      ? all.filter((option) => matchesOption(option, text)).length
      : all.length
    setAnnouncement(
      text
        ? count
          ? `${count} ${count === 1 ? "option" : "options"}`
          : "No matches"
        : ""
    )
  }

  const renderValue = (option: MorphSelectOption | undefined) =>
    option ? (
      <>
        {option.icon && (
          <span
            aria-hidden="true"
            className="grid size-5 shrink-0 place-items-center text-muted-foreground [&>img]:size-5 [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-4"
          >
            {option.icon}
          </span>
        )}
        <span className="min-w-0 truncate">{option.label}</span>
      </>
    ) : (
      <span className="font-normal text-muted-foreground">{placeholder}</span>
    )

  const showSearch = open && canSearch
  const layerKey = selected ?? "__empty"
  const changeForLayer: ChangeState =
    change.value === selected ? change : { ...change, fly: null }
  const rootStyle = {
    "--ms-h": "44px",
    "--ms-trigger-w": "0px",
    "--ms-panel-w": `${panelWidth}px`,
    "--ms-list-max": `${maxListHeight}px`,
  } as React.CSSProperties

  return (
    <div
      ref={rootRef}
      data-slot="morph-select"
      style={rootStyle}
      data-open={open || undefined}
      data-align={align}
      data-disabled={disabled || undefined}
      onBlur={onBlur}
      className={cn(
        "group relative inline-grid min-w-0 gap-2 text-sm text-foreground",
        align === "end" ? "justify-items-end" : "justify-items-start",
        open && "z-30",
        className
      )}
    >
      <span
        id={labelId}
        className={
          hideLabel ? "sr-only" : "text-sm font-medium text-muted-foreground"
        }
      >
        {label}
      </span>

      <motion.div
        style={{ width: anchorW }}
        className="relative h-[var(--ms-h)] max-w-full"
      >
        <span
          ref={measureRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none invisible static box-border flex h-[var(--ms-h)] w-max max-w-[min(20rem,calc(100vw-2rem))] items-center gap-2 whitespace-nowrap pl-3.5 pr-9 text-sm font-medium",
            "group-data-[ready]:absolute group-data-[ready]:top-0",
            align === "end"
              ? "group-data-[ready]:right-0"
              : "group-data-[ready]:left-0"
          )}
        >
          {renderValue(selectedOption)}
        </span>

        <motion.div
          style={{ width: shapeW, height: shapeH, borderRadius: radius }}
          className={cn(
            "absolute top-0 overflow-clip bg-card shadow-xs transition-[box-shadow,background-color] duration-200",
            "after:pointer-events-none after:absolute after:inset-0 after:z-[2] after:rounded-[inherit] after:border after:border-border after:content-[''] after:transition-colors after:duration-150",
            align === "end" ? "right-0 left-auto" : "left-0",
            open && "bg-popover shadow-lg",
            disabled && "opacity-55",
            !open &&
              !disabled &&
              "hover:bg-muted/60 hover:after:border-foreground/30"
          )}
        >
          <div className="absolute left-0 right-0 top-0 z-[1] h-[var(--ms-h)]">
            <button
              ref={triggerRef}
              type="button"
              role="combobox"
              aria-labelledby={labelId}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && !canSearch && current !== null
                  ? optionId(indexOf.get(current) ?? 0)
                  : undefined
              }
              disabled={disabled}
              inert={showSearch || undefined}
              tabIndex={showSearch ? -1 : 0}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false
                  return
                }
                if (open) close(true)
                else openList()
              }}
              onKeyDown={(event) => onKey(event, false)}
              onKeyUp={(event) => {
                if (event.key === " ") {
                  window.setTimeout(() => {
                    suppressClick.current = false
                  })
                }
              }}
              className="absolute inset-0 box-border flex h-[var(--ms-h)] w-full touch-manipulation cursor-pointer items-center gap-2 whitespace-nowrap border-0 bg-transparent pl-3.5 pr-9 text-left text-sm font-medium text-inherit outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed"
            >
              <span
                ref={slotRef}
                data-hidden={showSearch || undefined}
                className={cn(
                  "relative block h-full min-w-0 flex-1 transition-opacity duration-100",
                  showSearch && "opacity-0"
                )}
              >
                <AnimatePresence initial={false} custom={changeForLayer}>
                  <motion.span
                    key={layerKey}
                    custom={changeForLayer}
                    variants={reduced ? valueFadeVariants : valueVariants}
                    initial="enter"
                    animate="rest"
                    exit="exit"
                    transition={
                      reduced
                        ? { duration: DURATION_INSTANT }
                        : changeForLayer.fly
                          ? { x: FLY, y: FLY, opacity: { duration: 0 } }
                          : {
                              y: GLIDE,
                              opacity: {
                                duration: DURATION_FAST,
                                ease: ENTER_EASE,
                              },
                              filter: {
                                duration: DURATION_FAST,
                                ease: ENTER_EASE,
                              },
                            }
                    }
                    className="absolute inset-0 flex min-w-0 items-center gap-2"
                  >
                    {renderValue(selectedOption)}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>

            {canSearch && (
              <motion.div
                inert={!showSearch || undefined}
                initial={false}
                animate={
                  showSearch
                    ? { opacity: 1, filter: "blur(0px)" }
                    : {
                        opacity: 0,
                        filter: reduced
                          ? "blur(0px)"
                          : `blur(${BLUR_SUBTLE}px)`,
                      }
                }
                transition={
                  showSearch
                    ? {
                        duration: DURATION_FAST,
                        ease: ENTER_EASE,
                        delay: reduced ? 0 : 0.02,
                      }
                    : { duration: DURATION_INSTANT, ease: STANDARD_EASE }
                }
                className={cn(
                  "absolute inset-0 flex items-center gap-2 pl-3.5 pr-0.5",
                  !showSearch && "pointer-events-none"
                )}
              >
                <Search
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-label={`Search ${label.toLowerCase()}`}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    open && current !== null
                      ? optionId(indexOf.get(current) ?? 0)
                      : undefined
                  }
                  placeholder={
                    searchPlaceholder ?? selectedOption?.label ?? "Search"
                  }
                  value={query}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => onQuery(event.target.value)}
                  onKeyDown={(event) => onKey(event, true)}
                  className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
                <AnimatePresence initial={false}>
                  {query && (
                    <motion.button
                      key="clear"
                      type="button"
                      aria-label="Clear search"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onQuery("")
                        inputRef.current?.focus()
                      }}
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{
                        opacity: 0,
                        scale: 0.7,
                        transition: { duration: DURATION_INSTANT },
                      }}
                      transition={reduced ? { duration: 0 } : GLIDE}
                      className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-foreground/[0.08] p-0 text-muted-foreground hover:bg-foreground/15 hover:text-foreground"
                    >
                      <X
                        className="size-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </motion.button>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  aria-label={`Close ${label.toLowerCase()}`}
                  onClick={() => close(true)}
                  className="size-9 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 transition-colors duration-150 hover:bg-foreground/[0.08]"
                />
              </motion.div>
            )}

            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={reduced ? { duration: 0 } : GLIDE}
              className="pointer-events-none absolute right-3 top-1/2 -mt-2 grid size-4 place-items-center text-muted-foreground"
            >
              <ChevronDown className="size-4" strokeWidth={1.75} />
            </motion.span>
          </div>

          <motion.div
            ref={listFaceRef}
            inert={!open || undefined}
            aria-hidden={!open || undefined}
            initial={false}
            animate={
              open
                ? { opacity: 1, y: 0, filter: "blur(0px)" }
                : {
                    opacity: 0,
                    y: reduced ? 0 : -4,
                    filter: reduced ? "blur(0px)" : `blur(${BLUR_SUBTLE}px)`,
                  }
            }
            transition={
              open
                ? {
                    y: GROW,
                    opacity: {
                      duration: DURATION_FAST,
                      ease: ENTER_EASE,
                      delay: reduced ? 0 : 0.03,
                    },
                    filter: {
                      duration: DURATION_FAST,
                      ease: ENTER_EASE,
                      delay: reduced ? 0 : 0.03,
                    },
                  }
                : { duration: DURATION_INSTANT, ease: STANDARD_EASE }
            }
            className={cn(
              "absolute top-[var(--ms-h)] box-border w-[max(var(--ms-trigger-w),min(var(--ms-panel-w),calc(100vw-2rem)))] px-1.5 pb-1.5",
              "before:absolute before:left-3.5 before:right-3.5 before:top-0 before:h-px before:bg-border/70 before:content-['']",
              align === "end" ? "right-0 left-auto" : "left-0",
              !open && "pointer-events-none"
            )}
          >
            <div
              ref={scrollRef}
              className="max-h-[var(--ms-list-max)] overflow-y-auto overscroll-contain pt-1.5 [scrollbar-width:thin]"
            >
              <div
                id={listId}
                role="listbox"
                aria-labelledby={labelId}
                className="relative grid gap-0.5"
              >
                <motion.span
                  style={{ y: hy, height: hh, opacity: ho }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 top-0 rounded-2xl bg-foreground/[0.065]"
                />
                {visibleSections.map((section, sectionIdx) => {
                  const rows = section.options.map((option) => {
                    const index = indexOf.get(option.value) ?? 0
                    const isSelected = option.value === selected
                    const isActive = option.value === current
                    return (
                      <div
                        key={option.value}
                        id={optionId(index)}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        data-active={isActive || undefined}
                        ref={(node) => {
                          if (node) optionRefs.current.set(option.value, node)
                          else optionRefs.current.delete(option.value)
                        }}
                        onPointerMove={(event) => {
                          if (
                            event.pointerType === "mouse" &&
                            !option.disabled &&
                            option.value !== current
                          ) {
                            setActive(option.value)
                          }
                        }}
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={(event) => commit(option, event.currentTarget)}
                        className={cn(
                          "relative flex min-h-9 box-border select-none items-center gap-2 rounded-2xl pl-2 pr-2.5 transition-colors duration-150",
                          option.disabled
                            ? "cursor-not-allowed text-muted-foreground opacity-60"
                            : isActive || isSelected
                              ? "cursor-pointer text-foreground"
                              : "cursor-pointer text-muted-foreground"
                        )}
                      >
                        <span
                          data-part="value"
                          className="flex min-w-0 flex-1 items-center gap-2 font-medium"
                        >
                          {option.icon && (
                            <span
                              aria-hidden="true"
                              className="grid size-5 shrink-0 place-items-center text-muted-foreground [&>img]:size-5 [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-4"
                            >
                              {option.icon}
                            </span>
                          )}
                          <span className="min-w-0 truncate">
                            {option.label}
                          </span>
                        </span>
                        {option.meta && (
                          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                            {option.meta}
                          </span>
                        )}
                        <span
                          data-on={isSelected || undefined}
                          aria-hidden="true"
                          className={cn(
                            "grid size-4 shrink-0 place-items-center text-foreground transition-[opacity,transform] duration-150",
                            isSelected
                              ? "scale-100 opacity-100"
                              : "scale-75 opacity-0"
                          )}
                        >
                          <Check className="size-4" strokeWidth={1.75} />
                        </span>
                      </div>
                    )
                  })

                  return section.label ? (
                    <div
                      key={section.key}
                      role="group"
                      aria-labelledby={`${uid}-${section.key}`}
                      className={cn("grid gap-0.5", sectionIdx > 0 && "mt-1")}
                    >
                      <div
                        id={`${uid}-${section.key}`}
                        role="presentation"
                        className="px-2.5 pb-1 pt-2 text-xs font-normal text-muted-foreground"
                      >
                        {section.label}
                      </div>
                      {rows}
                    </div>
                  ) : (
                    <div
                      key={section.key}
                      role="presentation"
                      className={cn("grid gap-0.5", sectionIdx > 0 && "mt-1")}
                    >
                      {rows}
                    </div>
                  )
                })}
                {resultCount === 0 && (
                  <p className="m-0 px-2.5 pb-3.5 pt-3 text-sm text-muted-foreground">
                    No matches for “{query.trim()}”
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {name && <input type="hidden" name={name} value={selected ?? ""} />}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}

export default MorphSelect
