"use client"

import { ChevronDown, ListTodo } from "lucide-react"
import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  type HTMLMotionProps,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Variants,
} from "motion/react"
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const

const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const

const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const

const GROW = { duration: 0.3, ease: EASE_OUT } as const
const SHRINK = { duration: 0.24, ease: EASE_OUT } as const

const ROLL_VARIANTS: Variants = {
  initial: { opacity: 0, y: "90%", filter: "blur(3px)" },
  animate: {
    opacity: 1,
    y: "0%",
    filter: "blur(0px)",
    transition: SPRING_SWAP,
  },
  exit: {
    opacity: 0,
    y: "-90%",
    filter: "blur(3px)",
    transition: { duration: 0.14, ease: EASE_OUT },
  },
}

export type TodoItemStatus =
  | "pending"
  | "in-progress"
  | "completed"
  | "cancelled"

export interface TodoItem {
  /** Unique key for the row. */
  id: string
  /** Task text; struck through when completed. */
  title: ReactNode
  /** Task state; sets the icon and text tone. Default: "pending" */
  status?: TodoItemStatus
  /** Ring fill from 0 to 100 while in progress; unset spins a partial ring. */
  progress?: number
  /** Muted text at the end of the row, such as a time or count. */
  detail?: ReactNode
}

export const todoListMessages = {
  title: "To-dos",
  label: "Agent task list",
  progress: "{completed} of {total} tasks completed",
  empty: "No tasks yet",
  pending: "Pending",
  inProgress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
}

export type TodoListMessages = typeof todoListMessages

const STATUS_MESSAGE = {
  pending: "pending",
  "in-progress": "inProgress",
  completed: "completed",
  cancelled: "cancelled",
} as const satisfies Record<TodoItemStatus, keyof TodoListMessages>

export interface TodoListProps {
  /** The tasks, each with a status. */
  items: TodoItem[]
  /** Header text. Default: "To-dos" */
  title?: ReactNode
  /** Whether the list is expanded, for controlled use. */
  open?: boolean
  /** Whether the list starts expanded when uncontrolled. Default: true */
  defaultOpen?: boolean
  /** Called with the new state when the list expands or collapses. */
  onOpenChange?: (open: boolean) => void
  /** Collapses the list once every task is completed. Default: true */
  collapseOnComplete?: boolean
  /** Height in px before the task list scrolls. Default: 248 */
  maxHeight?: number
  /** Override any built-in string. `{completed}` and `{total}` fill `progress`. */
  labels?: Partial<TodoListMessages>
  /** Classes merged onto the root element. */
  className?: string
}

function formatTemplate(
  template: string,
  values?: Record<string, string | number>
) {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name]
    return value === undefined ? match : String(value)
  })
}

function useControllable<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (next: T) => void
) {
  const [internal, setInternal] = useState(defaultValue)
  const latest = useRef({ value, internal, onChange })
  useLayoutEffect(() => {
    latest.current = { value, internal, onChange }
  })
  const set = useCallback((next: T) => {
    const current = latest.current
    if (current.value === undefined) setInternal(next)
    if (
      (current.value === undefined ? current.internal : current.value) !== next
    ) {
      current.onChange?.(next)
    }
  }, [])
  return [value === undefined ? internal : value, set, setInternal] as const
}

function useStatusOpen<Status>({
  status,
  initialStatus = status,
  decide,
  open,
  defaultOpen,
  onOpenChange,
}: {
  status: Status
  initialStatus?: Status
  decide: (previous: Status, next: Status) => boolean | undefined
  open?: boolean
  defaultOpen: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [currentOpen, setOpen, setInternal] = useControllable(
    open,
    defaultOpen,
    onOpenChange
  )
  const [seenStatus, setSeenStatus] = useState(initialStatus)
  const [request, setRequest] = useState<{
    open: boolean
    from: boolean
  } | null>(null)

  if (status !== seenStatus) {
    setSeenStatus(status)
    const wanted = decide(seenStatus, status)
    if (wanted !== undefined) {
      if (open === undefined) setInternal(wanted)
      setRequest({ open: wanted, from: currentOpen })
    }
  }

  const notify = useRef(onOpenChange)
  useLayoutEffect(() => {
    notify.current = onOpenChange
  })
  useEffect(() => {
    if (request && request.open !== request.from) {
      notify.current?.(request.open)
    }
  }, [request])

  return [currentOpen, setOpen] as const
}

/**
 * A bordered card whose bottom edge glides smoothly via clip-path when its
 * content grows or shrinks, without animating layout height.
 */
function ClipResizeFrame({
  radius = 16,
  className,
  style,
  children,
  ...props
}: Omit<HTMLMotionProps<"div">, "children" | "style"> & {
  radius?: number
  style?: CSSProperties
  children: ReactNode
}) {
  const reduce = useReducedMotion() ?? false
  const surfaceRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const gap = useMotionValue(0)

  const clip = (value: number, round: number) =>
    `inset(0 0 ${value}px 0 round ${round}px)`

  const frameClip = useTransform(gap, (value) =>
    Math.abs(value) > 0.5 ? clip(value, radius) : "none"
  )
  const surfaceClip = useTransform(gap, (value) =>
    Math.abs(value) > 0.5 ? clip(value, radius - 1) : "none"
  )

  useLayoutEffect(() => {
    const surface = surfaceRef.current
    const content = contentRef.current
    if (!surface || !content || typeof ResizeObserver === "undefined") return

    const measure = () => content.offsetHeight
    let last = measure()
    let held: number | null = null
    let controls: AnimationPlaybackControls | undefined

    const release = () => {
      held = null
      surface.style.height = ""
      gap.set(0)
    }

    const observer = new ResizeObserver(() => {
      const next = measure()
      if (next === last) return
      const visible = (held ?? last) - gap.get()
      last = next
      controls?.stop()

      if (reduce) {
        release()
        return
      }

      const from = Math.max(next, visible)
      held = from > next ? from : null
      surface.style.height = held === null ? "" : `${held}px`
      gap.set(from - visible)
      controls = animate(gap, from - next, {
        ...(next < visible ? SHRINK : GROW),
        onComplete: () => {
          if (held !== null) release()
        },
      })
    })
    observer.observe(content)
    return () => {
      observer.disconnect()
      controls?.stop()
    }
  }, [gap, reduce])

  return (
    <motion.div
      {...props}
      style={{ ...style, borderRadius: radius, clipPath: frameClip }}
      className={cn("bg-border p-px", className)}
    >
      <motion.div
        ref={surfaceRef}
        style={{ borderRadius: radius - 1, clipPath: surfaceClip }}
        className="overflow-hidden bg-card"
      >
        <div ref={contentRef}>{children}</div>
      </motion.div>
    </motion.div>
  )
}

function RollText({
  value,
  children,
}: {
  value: string
  children: ReactNode
}) {
  const reduce = useReducedMotion() ?? false

  return (
    <span
      className="relative -my-[0.08em] inline-block max-w-full whitespace-nowrap py-[0.08em] align-bottom"
      style={{
        clipPath: "inset(0 -999px)",
        WebkitClipPath: "inset(0 -999px)",
      }}
    >
      <span aria-hidden className="invisible inline-block whitespace-nowrap">
        {children}
      </span>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          variants={ROLL_VARIANTS}
          initial={reduce ? false : "initial"}
          animate={
            reduce
              ? { opacity: 1, filter: "blur(0px)", y: 0 }
              : "animate"
          }
          exit={reduce ? undefined : "exit"}
          className="absolute left-0 top-[0.08em] inline-block max-w-full truncate will-change-[opacity,filter,transform]"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function TodoHeaderIcon({ complete }: { complete: boolean }) {
  const reduce = useReducedMotion() ?? false

  return (
    <span
      aria-hidden="true"
      className="relative grid size-6 shrink-0 place-items-center"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {complete ? (
          <motion.svg
            key="complete"
            viewBox="0 0 24 24"
            initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={reduce ? { duration: 0 } : SPRING_SWAP}
            className="absolute size-5.5 overflow-visible text-emerald-500"
          >
            <circle cx="12" cy="12" r="9" fill="currentColor" />
            <motion.path
              d="M7.5 12.25 10.5 15.25 16.75 8.75"
              fill="none"
              stroke="var(--background)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={
                reduce ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }
              }
            />
          </motion.svg>
        ) : (
          <motion.span
            key="todo"
            initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
            transition={reduce ? { duration: 0 } : SPRING_SWAP}
            className="absolute grid place-items-center text-muted-foreground"
          >
            <ListTodo className="size-4" />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

function TodoStatusIcon({
  status,
  progress,
}: {
  status: TodoItemStatus
  progress?: number
}) {
  const reduce = useReducedMotion() ?? false
  const normalizedProgress =
    progress === undefined
      ? 0.68
      : Math.min(100, Math.max(0, progress)) / 100

  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      initial={false}
      className={cn(
        "mx-0.5 size-5 shrink-0 overflow-visible text-muted-foreground",
        status === "in-progress" && "text-foreground",
        status === "cancelled" && "text-destructive"
      )}
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={status === "pending" ? "2 3" : undefined}
        strokeLinecap="round"
        initial={false}
        animate={{ fillOpacity: status === "completed" ? 0.06 : 0 }}
        transition={
          reduce ? { duration: 0 } : { duration: 0.18, ease: EASE_OUT }
        }
        className={cn(status === "in-progress" && "opacity-20")}
      />
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        pathLength="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        initial={false}
        animate={{
          pathLength: status === "in-progress" ? normalizedProgress : 0,
          opacity: status === "in-progress" ? 1 : 0,
          rotate:
            status === "in-progress" && progress === undefined && !reduce
              ? 360
              : -90,
        }}
        transition={
          status === "in-progress" && progress === undefined && !reduce
            ? { rotate: { duration: 1.1, repeat: Infinity, ease: "linear" } }
            : reduce
              ? { duration: 0 }
              : SPRING_LAYOUT
        }
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.path
        d="M7.5 12.25 10.5 15.25 16.75 8.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{
          pathLength: status === "completed" ? 1 : 0,
          opacity: status === "completed" ? 1 : 0,
        }}
        transition={
          reduce ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }
        }
      />
      <motion.path
        d="M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        initial={false}
        animate={{
          pathLength: status === "cancelled" ? 1 : 0,
          opacity: status === "cancelled" ? 1 : 0,
        }}
        transition={
          reduce ? { duration: 0 } : { duration: 0.2, ease: EASE_OUT }
        }
      />
    </motion.svg>
  )
}

/**
 * Collapsible AI agent task checklist with live status rings, animated
 * strikethrough, rolling completion counter, and smooth clip-path resize.
 */
export function TodoList({
  items,
  title,
  open,
  defaultOpen = true,
  onOpenChange,
  collapseOnComplete = true,
  maxHeight = 248,
  labels,
  className,
}: TodoListProps) {
  const reduce = useReducedMotion() ?? false
  const t = useCallback(
    (
      key: keyof TodoListMessages,
      values?: Record<string, string | number>
    ) => formatTemplate(labels?.[key] ?? todoListMessages[key], values),
    [labels]
  )

  const baseId = useId()
  const triggerId = `${baseId}-trigger`
  const contentId = `${baseId}-content`
  const viewportRef = useRef<HTMLDivElement>(null)
  const completed = items.filter((item) => item.status === "completed").length
  const allComplete = items.length > 0 && completed === items.length
  const itemCount = items.length

  const [currentOpen, setOpen] = useStatusOpen({
    status: allComplete,
    initialStatus: false,
    open,
    defaultOpen,
    onOpenChange,
    decide: (wasComplete, isComplete) => {
      if (wasComplete && !isComplete) return true
      if (!wasComplete && isComplete && collapseOnComplete) return false
      return undefined
    },
  })

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || itemCount === 0) return

    const frame = requestAnimationFrame(() => {
      if (viewport.scrollHeight <= viewport.clientHeight) return
      if (typeof viewport.scrollTo === "function") {
        viewport.scrollTo({
          top: viewport.scrollHeight,
          behavior: reduce ? "auto" : "smooth",
        })
      } else {
        viewport.scrollTop = viewport.scrollHeight
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [itemCount, reduce])

  return (
    <ClipResizeFrame
      data-slot="todo-list"
      role="region"
      aria-label={t("label")}
      className={cn("w-full", className)}
    >
      <button
        id={triggerId}
        type="button"
        aria-expanded={currentOpen}
        aria-controls={contentId}
        onClick={() => setOpen(!currentOpen)}
        className="group flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <TodoHeaderIcon complete={allComplete} />
        <h3 className="min-w-0 flex-1 truncate text-sm font-medium text-foreground/90">
          {title ?? t("title")}
        </h3>
        <span
          className={cn(
            "shrink-0 text-xs font-medium tabular-nums text-muted-foreground",
            allComplete && "text-emerald-600 dark:text-emerald-400"
          )}
        >
          <span className="sr-only">
            {t("progress", { completed, total: items.length })}
          </span>
          <span aria-hidden="true" className="inline-flex">
            <RollText value={String(completed)}>{completed}</RollText>
            <span>/</span>
            <span>{items.length}</span>
          </span>
        </span>
        <motion.span
          aria-hidden="true"
          animate={{ rotate: currentOpen ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : SPRING_SWAP}
          className="text-muted-foreground/50 transition-colors group-hover:text-muted-foreground"
        >
          <ChevronDown className="size-3.5" />
        </motion.span>
      </button>

      <AnimatePresence initial={false} mode="popLayout">
        {currentOpen ? (
          <motion.div
            key="list"
            id={contentId}
            role="region"
            aria-labelledby={triggerId}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: 0.2, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              transition: { duration: 0.14, ease: EASE_OUT },
            }}
            className="w-full"
          >
            <div
              ref={viewportRef}
              className="overflow-y-auto px-2 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              style={{ maxHeight }}
            >
              {items.length ? (
                <ol aria-live="polite" className="space-y-0">
                  <AnimatePresence initial={false} mode="popLayout">
                    {items.map((item) => {
                      const status = item.status ?? "pending"
                      return (
                        <motion.li
                          layout="position"
                          key={item.id}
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
                          className="flex min-h-9 items-center gap-2.5 rounded-xl px-1.5 py-1"
                        >
                          <TodoStatusIcon
                            status={status}
                            progress={item.progress}
                          />
                          <span className="sr-only">
                            {t(STATUS_MESSAGE[status])}:{" "}
                          </span>
                          <span
                            className={cn(
                              "min-w-0 flex-1 truncate text-sm leading-5",
                              status === "pending" && "text-muted-foreground/65",
                              status === "in-progress" && "text-foreground",
                              status === "completed" &&
                                "text-muted-foreground/60",
                              status === "cancelled" &&
                                "text-muted-foreground/55"
                            )}
                          >
                            <span className="relative inline-block max-w-full">
                              {item.title}
                              <motion.span
                                aria-hidden="true"
                                initial={false}
                                animate={{
                                  scaleX: status === "completed" ? 1 : 0,
                                  opacity: status === "completed" ? 1 : 0,
                                }}
                                transition={
                                  reduce
                                    ? { duration: 0 }
                                    : {
                                        duration: 0.28,
                                        ease: EASE_OUT,
                                        delay: 0.06,
                                      }
                                }
                                className="absolute inset-x-0 top-1/2 h-px origin-left bg-current rtl:origin-right"
                              />
                            </span>
                          </span>
                          {item.detail ? (
                            <span className="shrink-0 text-sm text-muted-foreground/55">
                              {item.detail}
                            </span>
                          ) : null}
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ol>
              ) : (
                <p className="px-1.5 py-2 text-sm text-muted-foreground">
                  {t("empty")}
                </p>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </ClipResizeFrame>
  )
}
