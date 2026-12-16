"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  motion,
  useAnimate,
  useReducedMotion,
} from "motion/react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface TagInputProps {
  /** Visible field label. */
  label?: string
  /** Accessible name when no visible label is provided. */
  "aria-label"?: string
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  placeholder?: string
  description?: string
  disabled?: boolean
  id?: string
  className?: string
}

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
const SPRING_MORPH = {
  type: "spring" as const,
  visualDuration: 0.28,
  bounce: 0.12,
}
const DURATION_INSTANT = 0.1
const DURATION_FAST = 0.15
const DURATION_STANDARD = 0.22
const EASE_ENTER = [0.16, 1, 0.3, 1] as const
const EASE_STANDARD = [0.2, 0, 0, 1] as const
const EASE_IN_OUT = [0.4, 0, 0.2, 1] as const
const BLUR_SUBTLE = 2
const BLUR_SOFT = 4

function MotionText({ text }: { text: string }) {
  const reduced = useReducedMotion() ?? false
  const words = text.split(" ")
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="relative block" aria-hidden="true">
        <AnimatePresence initial={false} mode="popLayout">
          {words.map((word, index) => (
            <motion.span
              key={`${index}:${word}`}
              className="inline-block whitespace-pre"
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
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      y: "-0.35em",
                      filter: `blur(${BLUR_SUBTLE}px)`,
                      transition: {
                        duration: DURATION_INSTANT,
                        ease: [...EASE_STANDARD],
                      },
                    }
              }
              transition={
                reduced
                  ? { duration: DURATION_INSTANT }
                  : { duration: DURATION_STANDARD, ease: [...EASE_ENTER] }
              }
            >
              {index < words.length - 1 ? `${word} ` : word}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </>
  )
}

function MessageRow({
  id,
  text,
  className,
}: {
  id?: string
  text: string
  className?: string
}) {
  const reduced = useReducedMotion() ?? false
  const copyRef = React.useRef<HTMLSpanElement>(null)
  const [height, setHeight] = React.useState<number | "auto">("auto")

  React.useEffect(() => {
    const node = copyRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.span
      className="block overflow-hidden"
      initial={reduced ? false : { height: 0, opacity: 0 }}
      animate={{ height, opacity: 1 }}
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
          : {
              height: SPRING_SMOOTH,
              opacity: { duration: DURATION_FAST },
            }
      }
    >
      <motion.span
        ref={copyRef}
        id={id}
        className={className}
        initial={
          reduced ? false : { y: "0.35em", filter: `blur(${BLUR_SOFT}px)` }
        }
        animate={{ y: 0, filter: "blur(0px)" }}
        transition={{
          duration: reduced ? 0 : DURATION_STANDARD,
          ease: [...EASE_ENTER],
        }}
      >
        <MotionText text={text} />
      </motion.span>
    </motion.span>
  )
}

function FieldMessage({
  id,
  text,
  className,
}: {
  id?: string
  text?: string
  className?: string
}) {
  return (
    <AnimatePresence initial={false}>
      {text ? (
        <MessageRow key="message" id={id} text={text} className={className} />
      ) : null}
    </AnimatePresence>
  )
}

/**
 * Spring-animated tag input: new tags blur in where typed while the caret glides aside, removed tags
 * close their gap cleanly, and the shell follows wrapped rows on a spring. Backspace or Arrow keys
 * select an existing tag with a gliding highlight ring before removing it.
 */
export function TagInput({
  label,
  "aria-label": ariaLabel,
  value,
  defaultValue = [],
  onValueChange,
  placeholder = "Add a tag",
  description,
  disabled = false,
  id,
  className,
}: TagInputProps) {
  const generatedId = React.useId()
  const inputId = id ?? generatedId
  const hintId = description ? `${inputId}-description` : undefined

  const [internal, setInternal] = React.useState(defaultValue)
  const [draft, setDraft] = React.useState("")
  const [picked, setPicked] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState("")

  const reduced = useReducedMotion() ?? false
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const contentRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const ringRef = React.useRef<HTMLSpanElement>(null)
  const ringAt = React.useRef("")
  const [height, setHeight] = React.useState<number | "auto">("auto")

  const tags = value ?? internal
  const active = picked !== null && tags.includes(picked) ? picked : null

  React.useEffect(() => {
    const node = contentRef.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  React.useLayoutEffect(() => {
    const ring = ringRef.current
    const escaped =
      active !== null && typeof CSS !== "undefined" && CSS.escape
        ? CSS.escape(active)
        : active
    const node =
      escaped === null
        ? null
        : contentRef.current?.querySelector<HTMLElement>(
            `[data-tag="${escaped}"]`
          )
    if (!ring) return

    if (!node) {
      if (ringAt.current) {
        animate(
          ring,
          reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 },
          {
            duration: reduced ? 0 : DURATION_INSTANT,
            ease: [...EASE_STANDARD],
          }
        )
      }
      ringAt.current = ""
      return
    }

    const box = {
      x: node.offsetLeft,
      y: node.offsetTop,
      width: node.offsetWidth,
      height: node.offsetHeight,
    }
    const at = Object.values(box).join(" ")
    if (at === ringAt.current) return

    if (
      !reduced &&
      (ringAt.current || Number(getComputedStyle(ring).opacity) > 0.02)
    ) {
      animate(
        ring,
        { ...box, opacity: 1, scale: 1 },
        { ...SPRING_MORPH, opacity: { duration: DURATION_FAST } }
      )
    } else {
      animate(
        ring,
        { ...box, opacity: [0, 1], scale: [reduced ? 1 : 0.9, 1] },
        reduced
          ? { duration: 0, opacity: { duration: DURATION_INSTANT } }
          : {
              duration: 0,
              opacity: { duration: DURATION_FAST },
              scale: SPRING_SNAPPY,
            }
      )
    }
    ringAt.current = at
  })

  function say(message: string) {
    setNotice((previous) =>
      previous === message ? `${message}\u00a0` : message
    )
  }

  function update(next: string[]) {
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }

  function pick(tag: string | null) {
    setPicked(tag)
    if (tag !== null) {
      say(`${tag} selected. Press Backspace to remove it.`)
    }
  }

  function add() {
    if (disabled) return
    const tag = draft.trim()
    if (!tag) return
    const existing = tags.find(
      (item) => item.toLowerCase() === tag.toLowerCase()
    )
    if (existing) {
      const escaped =
        typeof CSS !== "undefined" && CSS.escape
          ? CSS.escape(existing)
          : existing
      const node = scope.current?.querySelector(`[data-tag="${escaped}"]`)
      if (node && !reduced) {
        animate(
          node,
          { scale: [1, 1.06, 1] },
          {
            duration: DURATION_STANDARD + DURATION_INSTANT,
            ease: [...EASE_IN_OUT],
          }
        )
      }
      say(`${existing} is already added`)
      return
    }
    update([...tags, tag])
    setDraft("")
    setPicked(null)
    say(`Added ${tag}`)
  }

  function remove(tag: string) {
    if (disabled) return
    update(tags.filter((item) => item !== tag))
    setPicked(null)
    say(`Removed ${tag}`)
    inputRef.current?.focus()
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled) return
    const { key, currentTarget: input } = event
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0
    const index = active === null ? tags.length : tags.indexOf(active)
    let handled = true
    if (key === "Enter" || key === ",") add()
    else if ((key === "Backspace" || key === "Delete") && active !== null) {
      remove(active)
    } else if (key === "Backspace" && atStart && tags.length) {
      pick(tags[tags.length - 1]!)
    } else if (
      key === "ArrowLeft" &&
      (atStart || active !== null) &&
      index > 0
    ) {
      pick(tags[index - 1]!)
    } else if (key === "ArrowRight" && active !== null) {
      pick(tags[index + 1] ?? null)
    } else if (key === "Escape" && active !== null) {
      pick(null)
    } else {
      handled = false
    }
    if (handled) event.preventDefault()
  }

  function onTagPointer(event: React.MouseEvent<HTMLElement>, tag?: string) {
    if (disabled) return
    if ((event.target as HTMLElement).closest("button")) return
    if (!tag) {
      event.preventDefault()
      return
    }
    pick(active === tag ? null : tag)
    inputRef.current?.focus()
  }

  const move = reduced ? { duration: 0 } : SPRING_MORPH
  const glide = reduced ? { duration: 0 } : SPRING_SMOOTH

  return (
    <div
      data-slot="tag-input"
      className={cn("grid w-full min-w-0", disabled && "opacity-50", className)}
    >
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-2 text-sm font-medium text-foreground"
        >
          {label}
        </label>
      ) : null}

      <motion.div
        ref={scope}
        initial={false}
        animate={{ height }}
        transition={glide}
        className={cn(
          "box-content overflow-hidden rounded-xl border border-input bg-card shadow-[0_0_0_6px_transparent] transition-[border-color,box-shadow] duration-200",
          !disabled && "hover:not-focus-within:border-foreground/30",
          "focus-within:border-foreground focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)]"
        )}
      >
        <div
          ref={contentRef}
          onClick={(event) => {
            if (!disabled && event.target === event.currentTarget) {
              inputRef.current?.focus()
            }
          }}
          className={cn(
            "relative box-border flex min-h-[42px] flex-wrap content-start items-center gap-1.5 p-[7px]",
            disabled ? "cursor-not-allowed" : "cursor-text"
          )}
        >
          <span
            ref={ringRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-[1] box-border rounded-full border border-brand bg-brand/15 opacity-0"
          />

          <AnimatePresence initial={false}>
            {!draft && !tags.length && (
              <motion.span
                key="placeholder"
                aria-hidden="true"
                initial={
                  reduced
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: "0.3em",
                        filter: `blur(${BLUR_SOFT}px)`,
                      }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, transition: { duration: 0 } }}
                transition={
                  reduced
                    ? { duration: DURATION_INSTANT }
                    : { duration: DURATION_STANDARD, ease: [...EASE_ENTER] }
                }
                className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-nowrap px-3 text-sm text-muted-foreground"
              >
                {placeholder}
              </motion.span>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((tag) => {
              const isPicked = tag === active
              return (
                <motion.span
                  key={tag}
                  layout={reduced ? false : "position"}
                  data-tag={tag}
                  data-picked={isPicked || undefined}
                  onMouseDown={(event) => onTagPointer(event)}
                  onClick={(event) => onTagPointer(event, tag)}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 0.9,
                          filter: `blur(${BLUR_SOFT}px)`,
                        }
                  }
                  animate={{
                    opacity: 1,
                    scale: 1,
                    filter: "blur(0px)",
                    transitionEnd: { filter: "none" },
                  }}
                  exit={
                    reduced
                      ? { opacity: 0, transition: { duration: 0 } }
                      : {
                          opacity: 0,
                          scale: 0.9,
                          filter: `blur(${BLUR_SUBTLE}px)`,
                          transition: {
                            duration: DURATION_INSTANT,
                            ease: [...EASE_STANDARD],
                          },
                        }
                  }
                  transition={
                    reduced
                      ? { duration: DURATION_INSTANT }
                      : {
                          ...SPRING_MORPH,
                          layout: move,
                          opacity: {
                            duration: DURATION_FAST,
                            ease: [...EASE_ENTER],
                          },
                          filter: {
                            duration: DURATION_STANDARD,
                            ease: [...EASE_ENTER],
                          },
                        }
                  }
                  className="relative inline-flex min-h-7 box-border cursor-default items-center gap-0.5 whitespace-nowrap rounded-full border border-border bg-muted pl-2.5 pr-1 text-sm text-foreground"
                >
                  <span className="relative z-[2]">{tag}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => remove(tag)}
                    aria-label={`Remove ${tag}`}
                    className={cn(
                      "relative z-[2] grid size-[22px] cursor-pointer place-items-center rounded-full border-0 bg-transparent transition-[background-color,color,transform] duration-150 hover:bg-card hover:text-foreground focus-visible:bg-card focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:pointer-events-none",
                      isPicked ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </motion.span>
              )
            })}
          </AnimatePresence>

          <motion.input
            layout={reduced ? false : "position"}
            transition={{ layout: move }}
            ref={inputRef}
            id={inputId}
            disabled={disabled}
            value={draft}
            aria-label={!label ? (ariaLabel ?? placeholder) : undefined}
            aria-describedby={hintId}
            placeholder={tags.length ? "" : placeholder}
            onChange={(event) => {
              setDraft(event.currentTarget.value)
              setPicked(null)
            }}
            onKeyDown={onKeyDown}
            onBlur={() => {
              add()
              setPicked(null)
            }}
            className="min-h-7 min-w-[80px] flex-[1_1_100px] box-border border-0 bg-transparent px-1.5 text-sm text-foreground placeholder:text-transparent focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed"
          />
        </div>
      </motion.div>

      <span className="sr-only" aria-live="polite">
        {notice}
      </span>

      <FieldMessage
        id={hintId}
        text={description}
        className="block pt-2 text-xs leading-relaxed text-muted-foreground"
      />
    </div>
  )
}

export default TagInput
