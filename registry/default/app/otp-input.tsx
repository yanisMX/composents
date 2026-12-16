"use client"

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

export type OTPStatus = "idle" | "error" | "success"
export type OTPCharset = "numeric" | "alphanumeric"

export interface OTPMessages {
  /** Spoken after each change. */
  progress: (entered: number, length: number) => string
  /** Spoken when a character is removed. */
  deleted: string
  /** Spoken instead of the character when `mask` is on. */
  masked: string
}

const REJECTED: Record<OTPCharset, RegExp> = {
  numeric: /[^0-9]/g,
  alphanumeric: /[^A-Z0-9]/g,
}

const MESSAGES: Record<OTPCharset, OTPMessages> = {
  numeric: {
    progress: (entered, length) => `${entered} of ${length} digits entered.`,
    deleted: "Deleted.",
    masked: "Digit",
  },
  alphanumeric: {
    progress: (entered, length) => `${entered} of ${length} characters entered.`,
    deleted: "Deleted.",
    masked: "Character",
  },
}

export interface OTPInputProps {
  /** Number of slots. Default: 6 */
  length?: number
  /** Accepted characters. "alphanumeric" takes A-Z and 0-9 and uppercases letters. Default: "numeric" */
  charset?: OTPCharset
  /** Controlled entered characters. */
  value?: string
  /** Initial characters when uncontrolled. Default: "" */
  defaultValue?: string
  /** Called whenever any character changes. */
  onChange?: (value: string) => void
  /** Fires once every slot is filled. */
  onComplete?: (value: string) => void
  /** Optional label above the slots. */
  label?: string
  /** Helper text shown below the slots while idle. */
  hint?: string
  /** Message shown when status is "success". */
  successMessage?: string
  /** Message shown when status is "error". */
  errorMessage?: string
  /** Validation feedback: "error" shakes, "success" draws a check. */
  status?: OTPStatus
  /** Render dots instead of typed characters. */
  mask?: boolean
  /** Disable typing and dim slots. */
  disabled?: boolean
  /** Focus the input on mount. */
  autoFocus?: boolean
  /** Browser autofill hint. Default: "one-time-code" for digits, "off" otherwise. */
  autoComplete?: string
  /** Screen reader announcements, to translate them. Defaults to English. */
  messages?: Partial<OTPMessages>
  /** Accessible name when there is no visible `label`. Default: "One-time passcode" */
  "aria-label"?: string
  /** Classes merged onto the root element. */
  className?: string
  /** Classes merged onto every slot. */
  slotClassName?: string
}

function sanitize(raw: string, length: number, charset: OTPCharset) {
  return raw.toUpperCase().replace(REJECTED[charset], "").slice(0, length)
}

function toSlots(raw: string, length: number, charset: OTPCharset) {
  const chars = sanitize(raw, length, charset)
  return Array.from({ length }, (_, i) => chars[i] ?? "")
}

export function OTPInput({
  length = 6,
  charset = "numeric",
  value: controlledValue,
  defaultValue = "",
  onChange,
  onComplete,
  label,
  hint,
  successMessage,
  errorMessage,
  status = "idle",
  mask = false,
  disabled = false,
  autoFocus = false,
  autoComplete = charset === "numeric" ? "one-time-code" : "off",
  messages,
  "aria-label": ariaLabel,
  className,
  slotClassName,
}: OTPInputProps) {
  const uid = React.useId()
  const spoken = { ...MESSAGES[charset], ...messages }
  const reduce = useReducedMotion()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const slotsRef = React.useRef<HTMLDivElement>(null)

  const controlled = controlledValue !== undefined
  const [slots, setSlots] = React.useState<string[]>(() =>
    toSlots(controlled ? controlledValue : defaultValue, length, charset)
  )
  const [focused, setFocused] = React.useState(false)
  const [active, setActive] = React.useState(0)
  const [announcement, setAnnouncement] = React.useState("")

  const announce = (text: string) =>
    setAnnouncement((prev) => (prev === text ? `${text}\u00a0` : text))

  const joined = slots.join("")
  const joinedRef = React.useRef(joined)

  React.useEffect(() => {
    joinedRef.current = joined
  }, [joined])

  React.useEffect(() => {
    if (!controlled) return
    const incoming = sanitize(controlledValue, length, charset)
    if (incoming !== joinedRef.current) setSlots(toSlots(incoming, length, charset))
  }, [controlled, controlledValue, length, charset])

  const commit = (next: string[]) => {
    const wasComplete = slots.every((c) => c !== "")
    const changed = next.flatMap((c, i) => (c !== slots[i] ? [i] : []))
    const entered = next.filter(Boolean).length
    const progress = spoken.progress(entered, length)
    if (changed.length === 1) {
      const char = next[changed[0]]
      announce(
        char
          ? `${mask ? spoken.masked : char}. ${progress}`
          : `${spoken.deleted} ${progress}`
      )
    } else if (changed.length > 1) {
      announce(progress)
    }
    setSlots(next)
    const str = next.join("")
    onChange?.(str)
    if (!wasComplete && next.every((c) => c !== "")) onComplete?.(str)
  }

  const clearSlot = (idx: number) => {
    const next = [...slots]
    next[idx] = ""
    commit(next)
  }

  const slotFromClientX = (clientX: number) => {
    const els = slotsRef.current?.children
    if (!els) return 0
    for (let i = 0; i < els.length; i++) {
      if (clientX < els[i].getBoundingClientRect().right) return i
    }
    return length - 1
  }

  const insert = (raw: string) => {
    const chars = sanitize(raw, length, charset)
    if (!chars) return
    // A whole code (paste, autofill) replaces everything; anything shorter goes in at the caret.
    const from = chars.length === length ? 0 : active
    const next = [...slots]
    let i = from
    for (const ch of chars) {
      if (i >= length) break
      next[i] = ch
      i++
    }
    commit(next)
    setActive(Math.min(i, length - 1))
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.key
    if (k.length === 1) {
      e.preventDefault()
      insert(k)
    } else if (k === "Backspace") {
      e.preventDefault()
      if (slots[active]) {
        clearSlot(active)
      } else if (active > 0) {
        clearSlot(active - 1)
        setActive((curr) => Math.max(curr - 1, 0))
      }
    } else if (k === "Delete") {
      e.preventDefault()
      clearSlot(active)
    } else if (
      k === "ArrowLeft" ||
      k === "ArrowRight" ||
      k === "Home" ||
      k === "End"
    ) {
      e.preventDefault()
      const to =
        k === "ArrowLeft"
          ? Math.max(active - 1, 0)
          : k === "ArrowRight"
            ? Math.min(active + 1, length - 1)
            : k === "Home"
              ? 0
              : length - 1
      setActive(to)
    }
  }

  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return
    e.preventDefault()
    insert(e.clipboardData.getData("text"))
  }

  const onChangeNative = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Autofill delivers the whole code here; touch keyboards deliver one character at a time.
    insert(e.target.value)
  }

  React.useEffect(() => {
    if (status !== "error" || reduce || !slotsRef.current) return
    animate(
      slotsRef.current,
      { x: [0, -5, 5, -3, 3, -1, 0] },
      { duration: 0.45, ease: EASE_OUT }
    )
  }, [status, reduce])

  const showSuccess = status === "success"
  const activeIndex = focused ? active : -1
  const message = showSuccess
    ? successMessage
    : status === "error"
      ? errorMessage
      : hint

  return (
    <div
      data-slot="otp-input"
      className={cn("inline-flex flex-col gap-2", className)}
    >
      {label ? (
        <label
          htmlFor={`${uid}-input`}
          className="text-sm font-medium text-foreground"
        >
          {label}
        </label>
      ) : null}

      <fieldset
        className="relative m-0 inline-flex w-max border-0 p-0"
        onMouseDown={(e) => {
          if (disabled) return
          e.preventDefault()
          const firstEmpty = slots.indexOf("")
          const cap = firstEmpty === -1 ? length - 1 : firstEmpty
          setActive(Math.min(slotFromClientX(e.clientX), cap))
          inputRef.current?.focus()
        }}
      >
        <input
          ref={inputRef}
          id={`${uid}-input`}
          inputMode={charset === "numeric" ? "numeric" : "text"}
          autoComplete={autoComplete}
          autoCapitalize={charset === "numeric" ? undefined : "characters"}
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-label={ariaLabel ?? (label ? undefined : "One-time passcode")}
          aria-invalid={status === "error"}
          value=""
          maxLength={length}
          onKeyDown={onKeyDown}
          onChange={onChangeNative}
          onPaste={onPaste}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="absolute inset-0 z-20 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none disabled:cursor-not-allowed"
        />

        <div ref={slotsRef} className="flex items-center gap-2">
          {Array.from({ length }, (_, i) => {
            const char = slots[i] ?? ""
            const isActive = i === activeIndex
            return (
              <div
                key={`${uid}-${i}`}
                data-active={isActive}
                data-filled={char !== ""}
                className={cn(
                  "relative grid h-13 w-11 place-items-center overflow-hidden rounded-2xl border bg-card text-lg font-medium tabular-nums transition-colors duration-200",
                  char
                    ? "border-foreground/30 text-foreground"
                    : "border-border text-muted-foreground",
                  slotClassName,
                  // States come last so slotClassName never hides them.
                  showSuccess && "border-emerald-500/60",
                  status === "error" && "border-destructive/70",
                  isActive &&
                    !showSuccess &&
                    status !== "error" &&
                    "border-brand ring-2 ring-brand/20",
                  disabled && "opacity-50"
                )}
              >
                {isActive && !showSuccess ? (
                  <motion.span
                    aria-hidden="true"
                    animate={reduce ? undefined : { opacity: [1, 1, 0, 0] }}
                    transition={
                      reduce
                        ? undefined
                        : {
                            duration: 1,
                            repeat: Number.POSITIVE_INFINITY,
                            ease: "linear",
                          }
                    }
                    className={cn(
                      "pointer-events-none absolute top-1/2 h-5 w-px -translate-y-1/2 bg-brand",
                      char ? "right-2.5" : "left-1/2 -translate-x-1/2"
                    )}
                  />
                ) : null}

                <AnimatePresence initial={false}>
                  {char ? (
                    <motion.span
                      key={char}
                      initial={
                        reduce
                          ? { opacity: 0 }
                          : { y: 14, opacity: 0, filter: "blur(4px)" }
                      }
                      animate={
                        reduce
                          ? { opacity: 1 }
                          : { y: 0, opacity: 1, filter: "blur(0px)" }
                      }
                      exit={
                        reduce
                          ? { opacity: 0 }
                          : { y: -14, opacity: 0, filter: "blur(4px)" }
                      }
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { duration: 0.22, ease: EASE_OUT }
                      }
                      className="absolute inset-0 grid place-items-center leading-none"
                    >
                      {mask ? "•" : char}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        <AnimatePresence>
          {showSuccess ? (
            <motion.span
              initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { scale: 1, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
              transition={reduce ? { duration: 0 } : SPRING_PRESS}
              className="pointer-events-none absolute -right-7 top-1/2 -translate-y-1/2 text-emerald-500"
              aria-hidden="true"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <motion.path
                  d="M5 13l4 4L19 7"
                  initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { duration: 0.35, ease: EASE_OUT, delay: 0.1 }
                  }
                />
              </svg>
            </motion.span>
          ) : null}
        </AnimatePresence>
      </fieldset>

      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </span>

      {message ? (
        <p
          aria-live="polite"
          className={cn(
            "text-xs",
            showSuccess
              ? "text-emerald-500"
              : status === "error"
                ? "text-destructive"
                : "text-muted-foreground"
          )}
        >
          {message}
        </p>
      ) : null}
    </div>
  )
}
