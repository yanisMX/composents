"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react"
import { RotateCcw, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"

/* ================================================================================================
 * Shortcut model
 * ============================================================================================== */

export type Platform = "mac" | "other"

export interface ShortcutToken {
  /** What the key cap shows. */
  label: string
  /** Physical key id, matched against held keys. */
  id: string
  spoken: string
}

const MODIFIER_ORDER = ["mod", "ctrl", "alt", "shift", "meta"] as const
type Modifier = (typeof MODIFIER_ORDER)[number]

const isModifier = (part: string): part is Modifier =>
  (MODIFIER_ORDER as readonly string[]).includes(part)

const CODE_KEYS: Record<string, string> = {
  Comma: ",",
  Period: ".",
  Slash: "/",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Minus: "-",
  Equal: "=",
  Backquote: "`",
  Space: "space",
  Enter: "enter",
  NumpadEnter: "enter",
  Escape: "escape",
  Backspace: "backspace",
  Delete: "delete",
  Tab: "tab",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "pageup",
  PageDown: "pagedown",
}

const MODIFIER_KEYS: Record<string, string> = {
  Meta: "meta",
  OS: "meta",
  Control: "ctrl",
  Alt: "alt",
  AltGraph: "alt",
  Shift: "shift",
}

/** The physical key id for an event: "k", "1", "enter", "meta", "shift"... `null` for non-shortcut keys. */
export function keyId(
  event: Pick<KeyboardEvent, "key" | "code">
): string | null {
  const { code, key } = event
  if (MODIFIER_KEYS[key]) return MODIFIER_KEYS[key]
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase()
  if (/^Digit\d$/.test(code)) return code.slice(5)
  if (/^Numpad\d$/.test(code)) return code.slice(6)
  if (CODE_KEYS[code]) return CODE_KEYS[code]
  if (/^F\d{1,2}$/.test(key)) return key.toLowerCase()
  if (
    key === "CapsLock" ||
    key === "Fn" ||
    key === "Dead" ||
    key === "Unidentified" ||
    key === "Process"
  ) {
    return null
  }
  return key.length === 1 ? key.toLowerCase() : null
}

function splitShortcut(shortcut: string) {
  const parts = shortcut
    .toLowerCase()
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean)
  const key = parts.filter((part) => !isModifier(part)).pop() ?? ""
  return { mods: new Set(parts.filter(isModifier)), key }
}

/** One spelling per combination: on a Mac, Command is `mod`; elsewhere, Ctrl is. Modifiers come in a fixed order. */
export function normalizeShortcut(shortcut: string, platform: Platform) {
  const { mods, key } = splitShortcut(shortcut)
  if (platform === "mac" && mods.delete("meta")) mods.add("mod")
  if (platform === "other" && mods.delete("ctrl")) mods.add("mod")
  return [...MODIFIER_ORDER.filter((mod) => mods.has(mod)), key]
    .filter(Boolean)
    .join("+")
}

/** Reads a keydown into a shortcut string, or `null` while only modifiers are down. */
export function shortcutFromEvent(
  event: Pick<
    KeyboardEvent,
    "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey"
  >,
  platform: Platform
) {
  const key = keyId(event)
  if (!key || ["meta", "ctrl", "alt", "shift"].includes(key)) return null
  const mods: string[] = []
  if (platform === "mac" ? event.metaKey : event.ctrlKey) mods.push("mod")
  if (platform === "mac" ? event.ctrlKey : false) mods.push("ctrl")
  if (event.altKey) mods.push("alt")
  if (event.shiftKey) mods.push("shift")
  if (platform === "other" && event.metaKey) mods.push("meta")
  return normalizeShortcut([...mods, key].join("+"), platform)
}

/** True when a keydown matches this shortcut. */
export function matchesShortcut(
  event: Pick<
    KeyboardEvent,
    "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey"
  >,
  shortcut: string,
  platform: Platform
) {
  const pressed = shortcutFromEvent(event, platform)
  return !!pressed && pressed === normalizeShortcut(shortcut, platform)
}

const MAC_KEYS: Record<string, [string, string]> = {
  enter: ["↩", "Return"],
  backspace: ["⌫", "Delete"],
  delete: ["⌦", "Forward delete"],
  tab: ["⇥", "Tab"],
  escape: ["esc", "Escape"],
}

const SHARED_KEYS: Record<string, [string, string]> = {
  space: ["Space", "Space"],
  enter: ["Enter", "Enter"],
  escape: ["Esc", "Escape"],
  backspace: ["Backspace", "Backspace"],
  delete: ["Del", "Delete"],
  tab: ["Tab", "Tab"],
  up: ["↑", "Up arrow"],
  down: ["↓", "Down arrow"],
  left: ["←", "Left arrow"],
  right: ["→", "Right arrow"],
  home: ["Home", "Home"],
  end: ["End", "End"],
  pageup: ["PgUp", "Page up"],
  pagedown: ["PgDn", "Page down"],
  ",": [",", "Comma"],
  ".": [".", "Period"],
  "/": ["/", "Slash"],
  ";": [";", "Semicolon"],
  "'": ["'", "Quote"],
  "[": ["[", "Left bracket"],
  "]": ["]", "Right bracket"],
  "\\": ["\\", "Backslash"],
  "-": ["-", "Minus"],
  "=": ["=", "Equals"],
  "`": ["`", "Backtick"],
}

/** Key caps for a shortcut in platform order: ⌃ ⌥ ⇧ ⌘ on Mac, Ctrl Alt Shift Win elsewhere. */
export function shortcutTokens(
  shortcut: string,
  platform: Platform
): ShortcutToken[] {
  const { mods, key } = splitShortcut(normalizeShortcut(shortcut, platform))
  const tokens: ShortcutToken[] = []
  if (platform === "mac") {
    if (mods.has("ctrl"))
      tokens.push({ label: "⌃", id: "ctrl", spoken: "Control" })
    if (mods.has("alt"))
      tokens.push({ label: "⌥", id: "alt", spoken: "Option" })
    if (mods.has("shift"))
      tokens.push({ label: "⇧", id: "shift", spoken: "Shift" })
    if (mods.has("mod") || mods.has("meta"))
      tokens.push({ label: "⌘", id: "meta", spoken: "Command" })
  } else {
    if (mods.has("mod") || mods.has("ctrl"))
      tokens.push({ label: "Ctrl", id: "ctrl", spoken: "Control" })
    if (mods.has("alt")) tokens.push({ label: "Alt", id: "alt", spoken: "Alt" })
    if (mods.has("shift"))
      tokens.push({ label: "Shift", id: "shift", spoken: "Shift" })
    if (mods.has("meta"))
      tokens.push({ label: "Win", id: "meta", spoken: "Windows" })
  }
  if (key) {
    const named =
      (platform === "mac" ? MAC_KEYS[key] : undefined) ?? SHARED_KEYS[key]
    tokens.push(
      named
        ? { label: named[0], id: key, spoken: named[1] }
        : { label: key.toUpperCase(), id: key, spoken: key.toUpperCase() }
    )
  }
  return tokens
}

/** "⌘⇧K" on a Mac, "Ctrl+Shift+K" elsewhere, plus a spoken form for assistive technology. */
export function formatShortcut(shortcut: string, platform: Platform) {
  const tokens = shortcutTokens(shortcut, platform)
  return {
    text: tokens.map((token) => token.label).join(platform === "mac" ? "" : "+"),
    spoken: tokens.map((token) => token.spoken).join(" "),
  }
}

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

function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "mac"
  const hint =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent
  return /mac|iphone|ipad|ipod/i.test(hint) ? "mac" : "other"
}

/** The viewer's platform. Server renders assume a Mac and settle on the first client render. */
export function usePlatform(override?: Platform): Platform {
  const detected = React.useSyncExternalStore(
    subscribe,
    detectPlatform,
    () => "mac" as Platform
  )
  return override ?? detected
}

const EMPTY_SET: ReadonlySet<string> = new Set()

/** Keys held down right now, by physical id. Clears on window blur and after Command lifts. */
export function usePressedKeys(enabled = true) {
  const [held, setHeld] = React.useState<ReadonlySet<string>>(() => new Set())
  React.useEffect(() => {
    if (!enabled) return
    const update = (change: (next: Set<string>) => void) =>
      setHeld((current) => {
        const next = new Set(current)
        change(next)
        return next.size === current.size &&
          [...next].every((key) => current.has(key))
          ? current
          : next
      })
    const down = (event: KeyboardEvent) => {
      const id = keyId(event)
      if (id) update((next) => next.add(id))
    }
    const up = (event: KeyboardEvent) => {
      const id = keyId(event)
      update((next) => {
        if (id) next.delete(id)
        if (id === "meta") {
          ;[...next].forEach((key) => {
            if (!["ctrl", "alt", "shift"].includes(key)) next.delete(key)
          })
        }
        if (!event.metaKey) next.delete("meta")
        if (!event.ctrlKey) next.delete("ctrl")
        if (!event.altKey) next.delete("alt")
        if (!event.shiftKey) next.delete("shift")
      })
    }
    const clear = () =>
      setHeld((current) => (current.size ? new Set() : current))
    window.addEventListener("keydown", down, true)
    window.addEventListener("keyup", up, true)
    window.addEventListener("blur", clear)
    document.addEventListener("visibilitychange", clear)
    return () => {
      window.removeEventListener("keydown", down, true)
      window.removeEventListener("keyup", up, true)
      window.removeEventListener("blur", clear)
      document.removeEventListener("visibilitychange", clear)
    }
  }, [enabled])
  return enabled ? held : EMPTY_SET
}

/* ================================================================================================
 * Motion tokens
 * ============================================================================================== */

const SPRING_SNAPPY = {
  type: "spring" as const,
  visualDuration: 0.2,
  bounce: 0.15,
}
const SPRING_SMOOTH = {
  type: "spring" as const,
  visualDuration: 0.3,
  bounce: 0.05,
}
const DURATION_INSTANT = 0.1
const DURATION_FAST = 0.15
const DURATION_STANDARD = 0.22
const EASE_ENTER = [0.16, 1, 0.3, 1] as const
const BLUR_SUBTLE = 2
const BLUR_SOFT = 4
const STAGGER_ITEM = 0.03

/* ================================================================================================
 * ShortcutKbd & ShortcutKeys
 * ============================================================================================== */

export interface ShortcutKbdProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode
  /** Draws the key pushed down and lit, such as while it is held. */
  pressed?: boolean
  tone?: "default" | "warning"
  size?: "sm" | "md"
}

/** A key cap for inline copy, menus, or shortcut combinations. */
export const ShortcutKbd = React.forwardRef<HTMLElement, ShortcutKbdProps>(
  function ShortcutKbd(
    { children, pressed = false, tone = "default", size = "md", className, ...props },
    ref
  ) {
    return (
      <kbd
        ref={ref}
        {...props}
        data-size={size}
        data-pressed={pressed || undefined}
        data-tone={tone !== "default" ? tone : undefined}
        className={cn(
          "inline-grid box-border place-items-center whitespace-nowrap border border-b-2 border-foreground/20 bg-card font-sans text-xs font-medium leading-none tracking-normal tabular-nums text-foreground transition-[transform,border-color,background-color,color,border-bottom-width] duration-150",
          size === "sm"
            ? "h-[22px] min-w-[22px] rounded-[7px] px-[5px] pb-px"
            : "h-[26px] min-w-[26px] rounded-lg px-[7px] pb-px",
          pressed &&
            "translate-y-px border-brand/60 border-b bg-brand/15 text-brand duration-75",
          tone === "warning" &&
            "border-amber-500/60 bg-amber-500/15 text-foreground",
          className
        )}
      >
        {children}
      </kbd>
    )
  }
)
ShortcutKbd.displayName = "ShortcutKbd"

export interface ShortcutKeysProps {
  shortcut: string
  platform?: Platform
  /** Held key ids from `usePressedKeys`; matching caps light up. */
  pressed?: ReadonlySet<string>
  size?: "sm" | "md"
  className?: string
}

/** A shortcut rendered as key caps with a spoken label for assistive technology. */
export function ShortcutKeys({
  shortcut,
  platform: platformProp,
  pressed,
  size = "md",
  className,
}: ShortcutKeysProps) {
  const platform = usePlatform(platformProp)
  const tokens = shortcutTokens(shortcut, platform)
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1", className)}
      role="img"
      aria-label={tokens.map((token) => token.spoken).join(" ")}
    >
      {tokens.map((token, index) => (
        <ShortcutKbd
          key={`${index}-${token.id}`}
          size={size}
          pressed={pressed?.has(token.id)}
          aria-hidden="true"
        >
          {token.label}
        </ShortcutKbd>
      ))}
    </span>
  )
}

/* ================================================================================================
 * ShortcutRecorder
 * ============================================================================================== */

export interface ShortcutBinding {
  shortcut: string
  label: string
}

export interface ShortcutRecorderProps {
  label?: string
  hideLabel?: boolean
  value?: string | null
  defaultValue?: string | null
  /** `replaced` is the binding the new shortcut was taken from after "Use anyway", so the caller can unbind it. */
  onValueChange?: (
    value: string | null,
    details: { replaced?: ShortcutBinding }
  ) => void
  /** What the reset button restores. Defaults to `defaultValue`. */
  resetValue?: string | null
  /** Shortcuts already in use. Recording one of them asks before taking it. */
  bindings?: ShortcutBinding[]
  /** Also warn about combinations the browser or system keeps, such as ⌘W and ⌘C. On by default. */
  warnReserved?: boolean
  /** Require ⌘, Ctrl, or ⌥ (function keys are always allowed). On by default. */
  requireModifier?: boolean
  platform?: Platform
  placeholder?: string
  description?: string
  disabled?: boolean
  id?: string
  className?: string
}

const RESERVED: ShortcutBinding[] = [
  { shortcut: "mod+w", label: "Close tab" },
  { shortcut: "mod+t", label: "New tab" },
  { shortcut: "mod+n", label: "New window" },
  { shortcut: "mod+q", label: "Quit" },
  { shortcut: "mod+l", label: "Address bar" },
  { shortcut: "mod+r", label: "Reload" },
  { shortcut: "mod+shift+t", label: "Reopen tab" },
  { shortcut: "mod+c", label: "Copy" },
  { shortcut: "mod+v", label: "Paste" },
  { shortcut: "mod+x", label: "Cut" },
  { shortcut: "mod+z", label: "Undo" },
  { shortcut: "mod+a", label: "Select all" },
]

type PendingConflict = {
  shortcut: string
  conflict: ShortcutBinding
  reserved: boolean
}

const chipVariants: Variants = {
  enter: {
    opacity: 0,
    scale: 0.72,
    y: 4,
    filter: `blur(${BLUR_SUBTLE}px)`,
  },
  rest: (index: number) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      ...SPRING_SNAPPY,
      delay: index * STAGGER_ITEM,
      opacity: { duration: DURATION_FAST, delay: index * STAGGER_ITEM },
      filter: { duration: DURATION_FAST, delay: index * STAGGER_ITEM },
    },
  }),
  exit: {
    opacity: 0,
    scale: 0.8,
    filter: `blur(${BLUR_SUBTLE}px)`,
    transition: { duration: DURATION_INSTANT },
  },
}

const chipFadeVariants: Variants = {
  enter: { opacity: 0 },
  rest: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: "none",
    transition: { duration: DURATION_INSTANT },
  },
  exit: { opacity: 0, transition: { duration: DURATION_INSTANT } },
}

/**
 * Interactive keyboard shortcut recorder with live held-modifier feedback, platform-aware keycaps,
 * conflict and browser-reserved warnings, reset/clear controls, and screen-reader announcements.
 */
export function ShortcutRecorder({
  label = "Shortcut",
  hideLabel = false,
  value,
  defaultValue = null,
  onValueChange,
  resetValue,
  bindings = [],
  warnReserved = true,
  requireModifier = true,
  platform: platformProp,
  placeholder = "Record shortcut",
  description,
  disabled = false,
  id,
  className,
}: ShortcutRecorderProps) {
  const reduced = useReducedFlag()
  const platform = usePlatform(platformProp)
  const uid = React.useId()
  const buttonId = id ?? `${uid}-button`
  const labelId = `${uid}-label`
  const messageId = `${uid}-message`

  const [inner, setInner] = React.useState<string | null>(defaultValue)
  const current = value !== undefined ? value : inner
  const restoreTo = resetValue !== undefined ? resetValue : defaultValue

  const [recording, setRecording] = React.useState(false)
  const [live, setLive] = React.useState<string[]>([])
  const [pending, setPending] = React.useState<PendingConflict | null>(null)
  const [nudge, setNudge] = React.useState<string | null>(null)
  const [settled, setSettled] = React.useState(0)
  const [announcement, setAnnouncement] = React.useState("")
  const buttonRef = React.useRef<HTMLButtonElement>(null)

  const [messageHeight, setMessageHeight] = React.useState<number | null>(null)
  const messageObserverRef = React.useRef<ResizeObserver | null>(null)
  const measureMessage = React.useCallback((node: HTMLDivElement | null) => {
    messageObserverRef.current?.disconnect()
    messageObserverRef.current = null
    if (!node || typeof ResizeObserver === "undefined") {
      setMessageHeight(null)
      return
    }
    const observer = new ResizeObserver(() => {
      setMessageHeight(node.getBoundingClientRect().height)
    })
    observer.observe(node)
    messageObserverRef.current = observer
  }, [])

  React.useEffect(
    () => () => {
      messageObserverRef.current?.disconnect()
    },
    []
  )

  const spoken = (shortcut: string | null) =>
    shortcut ? formatShortcut(shortcut, platform).spoken : "none"

  const commit = React.useCallback(
    (next: string | null, replaced?: ShortcutBinding) => {
      setPending(null)
      setNudge(null)
      if (value === undefined) setInner(next)
      onValueChange?.(next, { replaced })
      setSettled((count) => count + 1)
      setAnnouncement(
        next
          ? `Shortcut set to ${formatShortcut(next, platform).spoken}`
          : "Shortcut cleared"
      )
    },
    [onValueChange, platform, value]
  )

  const start = () => {
    if (disabled) return
    setPending(null)
    setNudge(null)
    setLive([])
    setRecording(true)
    setAnnouncement(
      "Recording. Press the new shortcut, or Escape to cancel."
    )
  }

  const stop = () => {
    setRecording(false)
    setLive([])
  }

  const conflictFor = (shortcut: string): PendingConflict | null => {
    const normal = normalizeShortcut(shortcut, platform)
    if (current && normalizeShortcut(current, platform) === normal) return null
    const taken = bindings.find(
      (binding) => normalizeShortcut(binding.shortcut, platform) === normal
    )
    if (taken) return { shortcut, conflict: taken, reserved: false }
    const reserved = warnReserved
      ? RESERVED.find(
          (binding) => normalizeShortcut(binding.shortcut, platform) === normal
        )
      : undefined
    return reserved ? { shortcut, conflict: reserved, reserved: true } : null
  }

  const liveMods = (event: React.KeyboardEvent) => {
    const mods: string[] = []
    if (event.ctrlKey && platform === "mac") mods.push("ctrl")
    if (event.altKey) mods.push("alt")
    if (event.shiftKey) mods.push("shift")
    if (platform === "mac" ? event.metaKey : event.ctrlKey) mods.push("mod")
    if (platform === "other" && event.metaKey) mods.push("meta")
    return mods
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!recording) {
      if ((event.key === "Backspace" || event.key === "Delete") && current) {
        event.preventDefault()
        commit(null)
      }
      return
    }
    if (
      event.key === "Tab" &&
      !event.shiftKey &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      stop()
      return
    }
    event.preventDefault()
    event.stopPropagation()
    const bare =
      !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
    if (bare && event.key === "Escape") {
      stop()
      setAnnouncement("Recording canceled")
      return
    }
    if (bare && (event.key === "Backspace" || event.key === "Delete")) {
      stop()
      commit(null)
      return
    }
    const shortcut = shortcutFromEvent(event.nativeEvent, platform)
    if (!shortcut) {
      setLive(liveMods(event))
      return
    }
    const { mods, key } = splitShortcut(shortcut)
    const strong =
      mods.has("mod") ||
      mods.has("ctrl") ||
      mods.has("alt") ||
      mods.has("meta")
    if (requireModifier && !strong && !/^f\d+$/.test(key)) {
      const hint =
        platform === "mac" ? "Include ⌘, ⌃, or ⌥" : "Include Ctrl or Alt"
      setNudge(hint)
      setAnnouncement(hint)
      setLive(liveMods(event))
      return
    }
    stop()
    const conflict = conflictFor(shortcut)
    if (conflict) {
      setPending(conflict)
      setAnnouncement(
        `${formatShortcut(shortcut, platform).spoken} is ${
          conflict.reserved ? "reserved for" : "used by"
        } ${conflict.conflict.label}. Use anyway, or record another.`
      )
      return
    }
    commit(shortcut)
  }

  function onKeyUp(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (recording) setLive(liveMods(event))
  }

  const shown = pending?.shortcut ?? current
  const tokens = recording
    ? shortcutTokens(live.join("+"), platform)
    : shown
      ? shortcutTokens(shown, platform)
      : []
  const state = recording ? "recording" : pending ? "conflict" : "idle"
  const canReset =
    !recording && (pending !== null || (current ?? null) !== (restoreTo ?? null))
  const canClear = !recording && !!current && !pending

  const message = pending
    ? {
        tone: "warning" as const,
        key: `c-${pending.shortcut}`,
        body: (
          <>
            {pending.reserved ? "Reserved for" : "Already used by"}{" "}
            <strong className="font-medium text-foreground">
              {pending.conflict.label}
            </strong>
          </>
        ),
      }
    : nudge
      ? { tone: "hint" as const, key: `n-${nudge}`, body: <>{nudge}</> }
      : recording
        ? {
            tone: "hint" as const,
            key: "rec",
            body: <>Esc to cancel, Backspace to clear</>,
          }
        : description
          ? { tone: "hint" as const, key: "d", body: <>{description}</> }
          : null

  React.useEffect(() => {
    if (!settled) return
    const timer = window.setTimeout(() => setSettled(0), 700)
    return () => window.clearTimeout(timer)
  }, [settled])

  return (
    <div
      data-slot="shortcut-recorder"
      data-disabled={disabled || undefined}
      className={cn("grid min-w-0", className)}
    >
      <span
        id={labelId}
        className={
          hideLabel
            ? "sr-only"
            : "mb-2 justify-self-start text-sm font-medium text-foreground"
        }
      >
        {label}
      </span>

      <div
        data-state={state}
        className={cn(
          "relative flex h-11 min-w-0 box-border items-center rounded-xl border border-input bg-card transition-[border-color,background-color] duration-150",
          state === "idle" &&
            !disabled &&
            "hover:border-foreground/50 focus-within:border-foreground",
          state === "recording" && "border-brand bg-brand/[0.04]",
          state === "conflict" && "border-amber-500",
          disabled && "bg-muted opacity-50"
        )}
      >
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          disabled={disabled}
          aria-labelledby={`${labelId} ${buttonId}`}
          aria-describedby={message ? messageId : undefined}
          aria-pressed={recording}
          onClick={(event) => {
            if (recording) {
              if (event.detail !== 0) {
                stop()
                setAnnouncement("Recording canceled")
              }
              return
            }
            start()
          }}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => {
            if (recording) {
              stop()
              setNudge(null)
            }
          }}
          className="flex h-full min-w-0 flex-1 touch-manipulation cursor-pointer items-center rounded-xl border-0 bg-transparent pl-2.5 pr-1.5 text-left text-foreground outline-none disabled:cursor-not-allowed"
        >
          <span className="sr-only">
            {recording ? "Recording" : shown ? spoken(shown) : placeholder}
          </span>
          <span className="relative flex min-w-0 items-center gap-1" aria-hidden="true">
            {recording && (
              <motion.span
                animate={reduced ? undefined : { opacity: [1, 0.35, 1] }}
                transition={
                  reduced
                    ? undefined
                    : {
                        duration: 1.4,
                        repeat: Number.POSITIVE_INFINITY,
                        ease: "easeInOut",
                      }
                }
                className="ml-0.5 mr-1.5 size-[7px] shrink-0 rounded-full bg-brand"
              />
            )}
            <AnimatePresence initial={false} mode="popLayout">
              {tokens.map((token, index) => (
                <motion.span
                  key={token.id}
                  layout={reduced ? false : "position"}
                  custom={recording ? 0 : index}
                  variants={reduced ? chipFadeVariants : chipVariants}
                  initial="enter"
                  animate="rest"
                  exit="exit"
                  transition={
                    reduced ? { duration: 0 } : { layout: SPRING_SNAPPY }
                  }
                  className="inline-flex"
                >
                  <ShortcutKbd
                    pressed={recording || (settled > 0 && !pending)}
                    tone={pending ? "warning" : "default"}
                  >
                    {token.label}
                  </ShortcutKbd>
                </motion.span>
              ))}
              {tokens.length === 0 && (
                <motion.span
                  key={recording ? "prompt" : "placeholder"}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: 4,
                          filter: `blur(${BLUR_SUBTLE}px)`,
                        }
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{
                    opacity: 0,
                    transition: { duration: DURATION_INSTANT },
                  }}
                  transition={
                    reduced
                      ? { duration: DURATION_INSTANT }
                      : { duration: DURATION_FAST, ease: [...EASE_ENTER] }
                  }
                  className={cn(
                    "whitespace-nowrap pl-1 text-sm",
                    recording ? "text-foreground/80" : "text-muted-foreground"
                  )}
                >
                  {recording ? "Press keys" : placeholder}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </button>

        <span className="flex shrink-0 items-center gap-0.5 pr-1">
          <AnimatePresence initial={false}>
            {canReset && (
              <motion.button
                key="reset"
                type="button"
                aria-label={`Reset to ${
                  restoreTo ? formatShortcut(restoreTo, platform).spoken : "none"
                }`}
                onClick={() => {
                  commit(restoreTo ?? null)
                  buttonRef.current?.focus()
                }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.7,
                  transition: { duration: DURATION_INSTANT },
                }}
                transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
                className="grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-none active:bg-muted"
              >
                <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            )}
            {canClear && (
              <motion.button
                key="clear"
                type="button"
                aria-label="Clear shortcut"
                onClick={() => {
                  commit(null)
                  buttonRef.current?.focus()
                }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.7,
                  transition: { duration: DURATION_INSTANT },
                }}
                transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
                className="grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-none active:bg-muted"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
        </span>
      </div>

      <AnimatePresence initial={false}>
        {message && (
          <motion.div
            key="slot"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: messageHeight ?? "auto", opacity: 1 }}
            exit={{
              height: 0,
              opacity: 0,
              transition: reduced
                ? { duration: 0 }
                : {
                    height: SPRING_SMOOTH,
                    opacity: { duration: DURATION_INSTANT },
                  },
            }}
            transition={
              reduced
                ? { duration: 0 }
                : { height: SPRING_SMOOTH, opacity: { duration: DURATION_FAST } }
            }
            className="relative overflow-hidden"
          >
            <div ref={measureMessage}>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                  key={message.key}
                  id={messageId}
                  data-tone={message.tone}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: "0.35em",
                          filter: `blur(${BLUR_SOFT}px)`,
                        }
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{
                    opacity: 0,
                    transition: { duration: DURATION_INSTANT },
                  }}
                  transition={{
                    duration: reduced ? DURATION_INSTANT : DURATION_STANDARD,
                    ease: [...EASE_ENTER],
                  }}
                  className={cn(
                    "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 pt-2 text-xs leading-relaxed",
                    message.tone === "warning"
                      ? "text-foreground/80"
                      : "text-muted-foreground"
                  )}
                >
                  <span>
                    {message.tone === "warning" && (
                      <span
                        aria-hidden="true"
                        className="mb-px ml-px mr-1.5 inline-block size-1.5 rounded-full bg-amber-500 align-middle"
                      />
                    )}
                    {message.body}
                  </span>
                  {pending && (
                    <span className="inline-flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const taken = pending
                          commit(
                            taken.shortcut,
                            taken.reserved ? undefined : taken.conflict
                          )
                          buttonRef.current?.focus()
                        }}
                        className="cursor-pointer border-0 bg-transparent p-0 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-current focus-visible:decoration-current focus-visible:outline-none"
                      >
                        Use anyway
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPending(null)
                          setAnnouncement("Kept the previous shortcut")
                          buttonRef.current?.focus()
                        }}
                        className="cursor-pointer border-0 bg-transparent p-0 font-normal text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:text-foreground focus-visible:outline-none"
                      >
                        Cancel
                      </button>
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}

/* ================================================================================================
 * ShortcutList
 * ============================================================================================== */

export interface ShortcutListItem {
  label: string
  shortcut: string
  /** Extra words that match when searching. */
  keywords?: string
}

export interface ShortcutListGroup {
  label: string
  items: ShortcutListItem[]
}

export interface ShortcutListProps {
  groups: ShortcutListGroup[]
  /** Accessible name of the list. */
  label?: string
  searchable?: boolean
  searchPlaceholder?: string
  /** Light up caps as keys are held, and fade rows that do not use the held modifiers. On by default. */
  highlightPressed?: boolean
  platform?: Platform
  className?: string
}

/**
 * Searchable, grouped keyboard shortcut cheatsheet that lights up keycaps as modifiers are held.
 */
export function ShortcutList({
  groups,
  label = "Keyboard shortcuts",
  searchable = true,
  searchPlaceholder = "Search shortcuts",
  highlightPressed = true,
  platform: platformProp,
  className,
}: ShortcutListProps) {
  const reduced = useReducedFlag()
  const platform = usePlatform(platformProp)
  const held = usePressedKeys(highlightPressed)
  const [query, setQuery] = React.useState("")
  const searchRef = React.useRef<HTMLInputElement>(null)

  const heldMods = React.useMemo(
    () =>
      [...held].filter((key) => ["meta", "ctrl", "alt", "shift"].includes(key)),
    [held]
  )
  const words = query
    .trim()
    .toLowerCase()
    .replace(/[⌘]/g, " cmd ")
    .replace(/[⇧]/g, " shift ")
    .replace(/[⌥]/g, " alt ")
    .replace(/[⌃]/g, " ctrl ")
    .split(/[\s+]+/)
    .filter(Boolean)
  const aliases: Record<string, string> = {
    cmd: "command",
    command: "command",
    ctrl: "control",
    control: "control",
    opt: "option",
    option: platform === "mac" ? "option" : "alt",
    alt: platform === "mac" ? "option" : "alt",
    win: "windows",
    esc: "escape",
    return: platform === "mac" ? "return" : "enter",
  }

  const filtered = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!words.length) return true
        const tokens = shortcutTokens(item.shortcut, platform)
        const haystack = `${item.label} ${group.label} ${item.keywords ?? ""} ${tokens
          .map((token) => `${token.spoken} ${token.label}`)
          .join(" ")}`.toLowerCase()
        return words.every(
          (word) => haystack.includes(aliases[word] ?? word) || haystack.includes(word)
        )
      }),
    }))
    .filter((group) => group.items.length)

  const total = filtered.reduce((sum, group) => sum + group.items.length, 0)
  const rowTransition = reduced ? { duration: 0 } : SPRING_SMOOTH

  return (
    <section
      data-slot="shortcut-list"
      aria-label={label}
      className={cn("@container grid min-w-0 gap-3", className)}
    >
      {searchable && (
        <div className="flex h-9 box-border items-center gap-2 rounded-xl border border-input bg-card pl-3 pr-1.5 transition-colors duration-150 focus-within:border-foreground">
          <Search
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            type="search"
            placeholder={searchPlaceholder}
            value={query}
            aria-label={searchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault()
                setQuery("")
              }
            }}
            autoComplete="off"
            spellCheck={false}
            className="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          <span
            className="shrink-0 text-xs tabular-nums text-muted-foreground"
            aria-live="polite"
          >
            {query ? `${total} ${total === 1 ? "match" : "matches"}` : ""}
          </span>
          <AnimatePresence initial={false}>
            {query && (
              <motion.button
                key="clear"
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("")
                  searchRef.current?.focus()
                }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.7,
                  transition: { duration: DURATION_INSTANT },
                }}
                transition={reduced ? { duration: 0 } : SPRING_SNAPPY}
                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-foreground/[0.08] p-0 text-muted-foreground hover:text-foreground focus-visible:bg-foreground/15 focus-visible:text-foreground focus-visible:outline-none"
              >
                <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="grid items-start gap-x-6 gap-y-0 @[520px]:grid-cols-2">
        <AnimatePresence initial={false}>
          {filtered.map((group) => (
            <motion.section
              key={group.label}
              aria-label={group.label}
              initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={rowTransition}
              className="-mx-2 overflow-hidden px-2"
            >
              <h4 className="m-0 pb-1 pt-3 text-xs font-normal text-muted-foreground">
                {group.label}
              </h4>
              <ul className="m-0 grid list-none p-0">
                <AnimatePresence initial={false}>
                  {group.items.map((item, itemIdx) => {
                    const tokens = shortcutTokens(item.shortcut, platform)
                    const ids = tokens.map((token) => token.id)
                    const match =
                      held.size > 0 && ids.every((key) => held.has(key))
                    const dim =
                      heldMods.length > 0 &&
                      !match &&
                      !heldMods.every((mod) => ids.includes(mod))
                    return (
                      <motion.li
                        key={item.label}
                        data-match={match || undefined}
                        data-dim={dim || undefined}
                        initial={
                          reduced ? { opacity: 0 } : { opacity: 0, height: 0 }
                        }
                        animate={{ opacity: 1, height: "auto" }}
                        exit={
                          reduced ? { opacity: 0 } : { opacity: 0, height: 0 }
                        }
                        transition={rowTransition}
                        className="-mx-2 overflow-hidden"
                      >
                        <span
                          className={cn(
                            "flex min-h-9 items-center justify-between gap-3 rounded-[10px] px-2 transition-[opacity,background-color] duration-200",
                            itemIdx > 0 &&
                              !match &&
                              "border-t border-border/60 rounded-t-none",
                            dim && "opacity-35",
                            match && "rounded-[10px] border-t-transparent bg-brand/15"
                          )}
                        >
                          <span
                            className={cn(
                              "min-w-0 truncate text-sm transition-colors duration-150",
                              match ? "text-foreground" : "text-muted-foreground"
                            )}
                          >
                            {item.label}
                          </span>
                          <ShortcutKeys
                            shortcut={item.shortcut}
                            platform={platform}
                            pressed={held}
                            size="sm"
                          />
                        </span>
                      </motion.li>
                    )
                  })}
                </AnimatePresence>
              </ul>
            </motion.section>
          ))}
        </AnimatePresence>
        {total === 0 && (
          <p className="m-0 py-4 text-sm text-muted-foreground">
            No shortcuts match “{query.trim()}”
          </p>
        )}
      </div>
    </section>
  )
}

export default ShortcutRecorder
