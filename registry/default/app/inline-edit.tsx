"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type TargetAndTransition,
  type Variants,
} from "motion/react"
import { Check, CircleAlert, Pencil, X } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Click-to-edit text for titles and short descriptions. The text turns into an input in place with
 * matching typography and zero layout shift while the frame springs to fit typed text. Enter saves
 * optimistically and draws a confirmation check; Escape or a rejected promise rolls back cleanly.
 */
export interface InlineEditProps {
  /** Controlled saved value. External updates replace displayed text while idle. */
  value?: string
  /** Initial value when uncontrolled. */
  defaultValue?: string
  /** Persists the new value. Return a promise to show saving state, and reject to roll back. */
  onSave?: (next: string) => void | Promise<unknown>
  /** Accessible name, for example "Project name". */
  label?: string
  /** Returns a validation message when the draft cannot be saved. */
  validate?: (next: string) => string | null | undefined
  /** Shown when the value is empty. */
  placeholder?: string
  /** Wraps onto several lines and grows in height. Enter saves; Shift+Enter inserts a newline. */
  multiline?: boolean
  /** `title` for names and headings, `body` for descriptions. */
  variant?: "title" | "body"
  /** Semantic element wrapping the display text. */
  as?: "span" | "p" | "h1" | "h2" | "h3"
  className?: string
}

type Phase = "idle" | "saving" | "saved" | "failed"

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
const BLUR_SUBTLE = 2
const BLUR_SOFT = 4
const ENTER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]
const STANDARD_EASE: [number, number, number, number] = [0.2, 0, 0, 1]

const typingSpring = {
  ...SPRING_SNAPPY,
  visualDuration: DURATION_FAST,
  bounce: 0,
}

const blur = (px: number) => `blur(${px}px)`
const noop = () => () => {}

function useReducedFlag() {
  const hydrated = React.useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
  const reduced = useReducedMotion() ?? false
  return hydrated && reduced
}

const textMotion: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${direction * 0.3}em`,
    filter: blur(BLUR_SOFT),
  }),
  rest: {
    opacity: 1,
    y: "0em",
    filter: blur(0),
    transition: { duration: DURATION_STANDARD, ease: ENTER_EASE },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${direction * -0.3}em`,
    filter: blur(BLUR_SUBTLE),
    transition: { duration: DURATION_FAST, ease: STANDARD_EASE },
  }),
}

const textFade: Variants = {
  enter: { opacity: 0 },
  rest: { opacity: 1, transition: { duration: DURATION_FAST } },
  exit: { opacity: 0, transition: { duration: DURATION_INSTANT } },
}

const iconRest: TargetAndTransition = {
  opacity: 1,
  scale: 1,
  filter: blur(0),
}
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: blur(BLUR_SUBTLE),
}
const iconOut: TargetAndTransition = {
  ...iconIn,
  transition: { duration: DURATION_FAST, ease: STANDARD_EASE },
}
const fadeIn: TargetAndTransition = { opacity: 0 }
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: DURATION_INSTANT },
}
const iconEnter = {
  ...SPRING_SNAPPY,
  opacity: { duration: DURATION_FAST, ease: ENTER_EASE },
  filter: { duration: DURATION_FAST, ease: ENTER_EASE },
}

function DrawnCheck({ reduced }: { reduced: boolean }) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <motion.path
        d="M4 12.5l5 5L20 6.5"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          pathLength: {
            duration: DURATION_STANDARD,
            ease: ENTER_EASE,
            delay: 0.06,
          },
          opacity: { duration: 0.05, delay: 0.06 },
        }}
      />
    </svg>
  )
}

function Reveal({
  id,
  message,
  reduced,
}: {
  id: string
  message: {
    key: string
    tone: "error" | "failed"
    node: React.ReactNode
  } | null
  reduced: boolean
}) {
  const inner = React.useRef<HTMLSpanElement>(null)
  const height = useMotionValue(0)

  React.useEffect(() => {
    const node = inner.current
    if (!node || typeof ResizeObserver === "undefined") return
    let measured = false
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight
      if (!measured || reduced) {
        measured = true
        height.jump(next)
        return
      }
      animate(height, next, SPRING_SMOOTH)
    })
    observer.observe(node, { box: "border-box" })
    return () => {
      observer.disconnect()
      height.stop()
    }
  }, [height, reduced])

  return (
    <motion.span className="block overflow-hidden" style={{ height }}>
      <span ref={inner} id={id} className="relative block" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={1}>
          {message && (
            <motion.span
              key={message.key}
              data-tone={message.tone}
              custom={1}
              variants={reduced ? textFade : textMotion}
              initial="enter"
              animate="rest"
              exit="exit"
              className={cn(
                "flex items-start gap-1.5 pb-1 pl-[9px] pr-2 pt-1.5 text-xs font-normal leading-relaxed",
                message.tone === "error"
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {message.node}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

type CaretDocument = Document & {
  caretPositionFromPoint?: (
    x: number,
    y: number
  ) => { offsetNode: Node; offset: number } | null
  caretRangeFromPoint?: (x: number, y: number) => Range | null
}

export function InlineEdit({
  value,
  defaultValue = "",
  onSave,
  label = "Text",
  validate,
  placeholder = "",
  multiline = false,
  variant = "title",
  as: Tag = "span",
  className,
}: InlineEditProps) {
  const reduced = useReducedFlag()
  const ids = React.useId()
  const displayHintId = `${ids}-display`
  const editHintId = `${ids}-edit`
  const messageId = `${ids}-message`

  const initialValue = value ?? defaultValue
  const [committed, setCommitted] = React.useState(initialValue)
  const [shown, setShown] = React.useState(initialValue)
  const [seen, setSeen] = React.useState(value)
  const [layer, setLayer] = React.useState({ key: 0, direction: 1 })
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(initialValue)
  const [phase, setPhase] = React.useState<Phase>("idle")
  const [error, setError] = React.useState<string | null>(null)
  const [failed, setFailed] = React.useState<string | null>(null)
  const [flash, setFlash] = React.useState<"on" | "off" | null>(null)
  const [announcement, setAnnouncement] = React.useState("")

  const root = React.useRef<HTMLDivElement>(null)
  const display = React.useRef<HTMLButtonElement>(null)
  const control = React.useRef<HTMLInputElement | HTMLTextAreaElement | null>(
    null
  )
  const selection = React.useRef<number | "all" | null>(null)
  const focusDisplay = React.useRef(false)
  const saveRun = React.useRef(0)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const frame = React.useRef<HTMLSpanElement>(null)
  const box = React.useRef<HTMLSpanElement>(null)

  const frameWidth = useMotionValue<number | string>("100%")
  const boxHeight = useMotionValue<number | string>("auto")
  const size = React.useRef(0)
  const wasEditing = React.useRef(false)

  // Sync controlled value changes when idle.
  if (value !== undefined && value !== seen) {
    setSeen(value)
    if (value !== committed) {
      setCommitted(value)
      if (!editing && phase !== "saving" && value !== shown) {
        setShown(value)
        setLayer((current) => ({ key: current.key + 1, direction: 1 }))
      }
    }
  }

  const layerText = editing ? draft : shown
  const saving = phase === "saving"
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms))
  }
  React.useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const naturalSize = () => {
    const node = display.current
    return node
      ? parseFloat(getComputedStyle(node)[multiline ? "height" : "width"])
      : 0
  }

  const snap = (next: number) => {
    const field = control.current
    if (multiline && field) {
      field.style.height = `${next}px`
      field.scrollTop = 0
    }
    const surface = multiline ? box.current : frame.current
    if (surface) surface.style[multiline ? "height" : "width"] = `${next}px`
    ;(multiline ? boxHeight : frameWidth).jump(next)
  }

  const onContentChangeRef = React.useRef<() => void>(() => {})
  onContentChangeRef.current = () => {
    const next = naturalSize()
    const previous = size.current
    const typing = editing && wasEditing.current
    size.current = next
    wasEditing.current = editing
    if (!next) return
    const field = control.current
    if (multiline && field) {
      field.style.height = `${next}px`
      field.scrollTop = 0
    }
    const target = multiline ? boxHeight : frameWidth
    if (!previous || reduced || typeof target.get() !== "number") {
      snap(next)
      return
    }
    if (Math.abs(next - previous) < 0.1) return
    animate(
      target,
      next,
      multiline ? SPRING_SMOOTH : typing ? typingSpring : SPRING_MORPH
    )
  }

  React.useLayoutEffect(() => {
    onContentChangeRef.current()
  }, [layerText, editing, multiline, reduced])

  const onResizeRef = React.useRef<() => void>(() => {})
  onResizeRef.current = () => {
    const next = naturalSize()
    if (!next || Math.abs(next - size.current) < 0.1) return
    size.current = next
    snap(next)
  }

  React.useEffect(() => {
    const node = display.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => onResizeRef.current())
    observer.observe(node, { box: "border-box" })
    return () => observer.disconnect()
  }, [])

  React.useLayoutEffect(() => {
    const field = control.current
    if (editing && field && selection.current !== null) {
      const at = selection.current
      selection.current = null
      field.focus({ preventScroll: true })
      if (at === "all") field.select()
      else field.setSelectionRange(at, at)
    }
    if (!editing && focusDisplay.current) {
      focusDisplay.current = false
      display.current?.focus({ preventScroll: true })
    }
  })

  function startEdit(at: number | "all", text = shown) {
    if (editing || saving) return
    setDraft(text)
    setEditing(true)
    setError(null)
    setFailed(null)
    setFlash(null)
    if (phase !== "idle") setPhase("idle")
    selection.current = at
  }

  function caretAt(x: number, y: number) {
    const node = display.current?.querySelector(
      `[data-layer="${layer.key}"]`
    )?.firstChild
    if (!node || !shown) return shown.length
    const doc = document as CaretDocument
    const position = doc.caretPositionFromPoint?.(x, y)
    if (position) {
      return position.offsetNode === node
        ? Math.min(position.offset, shown.length)
        : shown.length
    }
    const range = doc.caretRangeFromPoint?.(x, y)
    return range && range.startContainer === node
      ? Math.min(range.startOffset, shown.length)
      : shown.length
  }

  function onDisplayClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (saving) return
    startEdit(
      event.detail === 0 ? "all" : caretAt(event.clientX, event.clientY)
    )
  }

  const clean = (text: string) =>
    multiline ? text.trim() : text.replace(/\s+/g, " ").trim()

  function submit(source: "key" | "button" | "blur") {
    const next = clean(draft)
    const problem = validate?.(next) || null
    if (problem) {
      setError(problem)
      if (source !== "blur") control.current?.focus()
      return
    }
    setEditing(false)
    setError(null)
    if (source !== "blur") focusDisplay.current = true
    if (next !== draft) {
      setLayer((current) => ({ key: current.key + 1, direction: 1 }))
    }
    if (next === shown) return
    const previous = committed
    const run = ++saveRun.current
    setShown(next)
    setPhase("saving")
    setAnnouncement(`Saving ${label.toLowerCase()}`)
    Promise.resolve()
      .then(() => onSave?.(next))
      .then(
        () => {
          if (run !== saveRun.current) return
          setCommitted(next)
          setPhase("saved")
          setAnnouncement(`${label} saved`)
          later(
            () => setPhase((current) => (current === "saved" ? "idle" : current)),
            1800
          )
        },
        () => {
          if (run !== saveRun.current) return
          setShown(previous)
          setLayer((current) => ({ key: current.key + 1, direction: -1 }))
          setPhase("failed")
          setFailed(next)
          setFlash("on")
          setAnnouncement("")
          later(
            () => setFlash((current) => (current === "on" ? "off" : current)),
            1400
          )
          later(
            () => setFlash((current) => (current === "off" ? null : current)),
            2000
          )
        }
      )
  }

  function cancel() {
    setEditing(false)
    setError(null)
    focusDisplay.current = true
    if (draft !== shown) {
      setLayer((current) => ({ key: current.key + 1, direction: -1 }))
    }
  }

  function retry() {
    if (!failed) return
    startEdit(failed.length, failed)
  }

  function onChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const next = event.target.value
    setDraft(next)
    if (error) setError(validate?.(clean(next)) || null)
  }

  function onKeyDown(
    event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      cancel()
      return
    }
    if (
      event.key === "Enter" &&
      !event.nativeEvent.isComposing &&
      !(multiline && event.shiftKey)
    ) {
      event.preventDefault()
      submit("key")
    }
  }

  function onBlur(event: React.FocusEvent<HTMLDivElement>) {
    if (!editing) return
    const next = event.relatedTarget as Node | null
    if (next && root.current?.contains(next)) return
    if (!next && !document.hasFocus()) return
    submit("blur")
  }

  const noun = label.toLowerCase()
  const message = error
    ? {
        key: `error:${error}`,
        tone: "error" as const,
        node: (
          <>
            <CircleAlert
              className="mt-0.5 size-3.5 shrink-0 text-destructive"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{error}</span>
          </>
        ),
      }
    : failed && !editing
      ? {
          key: `failed:${failed}`,
          tone: "failed" as const,
          node: (
            <>
              <CircleAlert
                className="mt-0.5 size-3.5 shrink-0 text-destructive"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>
                {`Couldn’t save “${failed}”, so the last saved ${noun} is back.`}{" "}
                <button
                  type="button"
                  onClick={retry}
                  className="ml-0.5 cursor-pointer rounded border-0 bg-transparent p-0 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-current"
                >
                  Try again
                </button>
              </span>
            </>
          ),
        }
      : null

  const slot = editing ? "edit" : phase
  const describedBy = (hint: string) =>
    [hint, message ? messageId : null].filter(Boolean).join(" ")

  const sharedMetricsClass = cn(
    "box-border m-0 rounded-xl border border-transparent bg-transparent text-left text-inherit [font:inherit] [letter-spacing:inherit]",
    variant === "body" ? "px-2 py-[5px]" : "px-2 py-[3px]"
  )

  const fieldProps = {
    value: draft,
    onChange,
    onKeyDown,
    placeholder,
    "aria-label": label,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(editHintId),
    autoComplete: "off",
    spellCheck: variant === "body",
    className: cn(
      sharedMetricsClass,
      "absolute left-0 top-0 z-[2] size-full resize-none overflow-hidden caret-foreground outline-none placeholder:text-muted-foreground placeholder:opacity-100 focus-visible:outline-none",
      multiline && "whitespace-pre-wrap break-words"
    ),
  }

  return (
    <div
      ref={root}
      data-slot="inline-edit"
      data-variant={variant}
      data-multiline={multiline || undefined}
      data-editing={editing || undefined}
      data-phase={phase}
      data-invalid={error ? "" : undefined}
      data-flash={flash ?? undefined}
      onBlur={onBlur}
      className={cn(
        "group/edit relative -ms-[9px] grid min-w-0",
        className
      )}
    >
      <Tag
        className={cn(
          "m-0 block min-w-0",
          multiline ? "pe-[38px]" : "pe-[66px]",
          variant === "title"
            ? "text-xl font-medium leading-[26px] text-foreground"
            : "text-sm font-normal leading-[21px] text-muted-foreground"
        )}
      >
        <motion.span
          ref={box}
          style={multiline ? { height: boxHeight } : undefined}
          className={cn(
            "relative max-w-full align-top",
            multiline ? "block" : "inline-block"
          )}
        >
          <button
            ref={display}
            type="button"
            onClick={onDisplayClick}
            tabIndex={editing ? -1 : undefined}
            aria-label={`${label}: ${shown || placeholder}`}
            aria-describedby={describedBy(displayHintId)}
            aria-disabled={saving || undefined}
            className={cn(
              sharedMetricsClass,
              "peer relative z-[1] block max-w-full",
              multiline && "w-full",
              editing && "invisible",
              editing && !multiline && "min-w-[5em] pe-6",
              saving ? "cursor-progress" : "cursor-text"
            )}
          >
            <span
              data-empty={layerText ? undefined : ""}
              className={cn(
                "relative block transition-opacity duration-200",
                !layerText && "text-muted-foreground",
                saving && "opacity-50 duration-150"
              )}
            >
              <AnimatePresence
                mode="popLayout"
                initial={false}
                custom={layer.direction}
              >
                <motion.span
                  key={layer.key}
                  data-layer={layer.key}
                  custom={layer.direction}
                  variants={reduced ? textFade : textMotion}
                  initial="enter"
                  animate="rest"
                  exit="exit"
                  className={cn(
                    "block",
                    multiline
                      ? "overflow-visible whitespace-pre-wrap break-words"
                      : "overflow-hidden text-ellipsis whitespace-pre"
                  )}
                >
                  {(layerText || placeholder || "\u200b") +
                    (multiline && editing ? "\u200b" : "")}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>

          {editing &&
            (multiline ? (
              <textarea
                ref={(node) => {
                  control.current = node
                }}
                {...fieldProps}
                rows={1}
                enterKeyHint="done"
              />
            ) : (
              <input
                ref={(node) => {
                  control.current = node
                }}
                {...fieldProps}
                type="text"
                enterKeyHint="done"
              />
            ))}

          <motion.span
            ref={frame}
            style={multiline ? undefined : { width: frameWidth }}
            className={cn(
              "pointer-events-none absolute bottom-0 left-0 top-0 z-0 box-border rounded-xl border border-transparent bg-transparent transition-[background-color,border-color,box-shadow] duration-150",
              multiline && "right-0",
              !editing &&
                !saving &&
                "peer-hover:bg-muted/80 peer-focus-visible:bg-muted/80",
              editing &&
                !error &&
                "border-foreground bg-card shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)]",
              error &&
                "border-destructive bg-card shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive)_24%,transparent)]",
              flash === "on" &&
                "border-destructive/30 bg-destructive/[0.09]",
              flash === "off" && "duration-300"
            )}
          >
            <span
              className={cn(
                "pointer-events-auto absolute grid min-h-7",
                multiline
                  ? "left-[calc(100%+8px)] top-0 mt-[calc(5px+10.5px-13px)]"
                  : "left-[calc(100%+6px)] top-1/2 -mt-3.5"
              )}
            >
              <AnimatePresence initial={false}>
                <motion.span
                  key={slot}
                  initial={reduced ? fadeIn : iconIn}
                  animate={iconRest}
                  exit={reduced ? fadeOut : iconOut}
                  transition={
                    reduced ? { duration: DURATION_FAST } : iconEnter
                  }
                  className="col-start-1 row-start-1 grid min-h-7 place-items-center justify-items-start"
                >
                  {slot === "edit" ? (
                    <span
                      className={cn(
                        "flex gap-1",
                        multiline && "flex-col"
                      )}
                    >
                      <button
                        type="button"
                        aria-label={`Save ${noun}`}
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={() => submit("button")}
                        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border border-transparent bg-foreground p-0 text-background transition-[background-color,transform] duration-150 hover:bg-foreground/85 active:scale-95"
                      >
                        <Check className="size-[15px]" strokeWidth={2} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel editing"
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={cancel}
                        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card p-0 text-muted-foreground transition-[background-color,color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted hover:text-foreground active:scale-95"
                      >
                        <X className="size-[15px]" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </span>
                  ) : slot === "saving" ? (
                    <motion.span
                      aria-hidden="true"
                      animate={reduced ? undefined : { rotate: 360 }}
                      transition={
                        reduced
                          ? undefined
                          : {
                              duration: 0.7,
                              repeat: Number.POSITIVE_INFINITY,
                              ease: "linear",
                            }
                      }
                      className={cn(
                        "ml-0.5 block size-3.5 rounded-full border-[1.5px] border-muted-foreground",
                        reduced
                          ? "border-t-transparent"
                          : "border-r-transparent"
                      )}
                    />
                  ) : slot === "saved" ? (
                    <span
                      aria-hidden="true"
                      className="ml-px grid place-items-center text-emerald-600 dark:text-emerald-400"
                    >
                      <DrawnCheck reduced={reduced} />
                    </span>
                  ) : slot === "failed" ? (
                    <CircleAlert
                      className="ml-px size-4 text-destructive"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <Pencil
                      className="ml-0.5 size-3.5 cursor-pointer text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/edit:opacity-100 group-focus-within/edit:opacity-100 hover:text-foreground"
                      strokeWidth={1.75}
                      aria-hidden="true"
                      onClick={() => startEdit(shown.length)}
                    />
                  )}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.span>
        </motion.span>
      </Tag>

      <Reveal id={messageId} message={message} reduced={reduced} />
      <span id={displayHintId} className="sr-only">
        Activate to edit.
      </span>
      <span id={editHintId} className="sr-only">
        {multiline
          ? "Enter saves, Shift+Enter adds a line break, Escape cancels."
          : "Enter saves, Escape cancels."}
      </span>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  )
}

export default InlineEdit
