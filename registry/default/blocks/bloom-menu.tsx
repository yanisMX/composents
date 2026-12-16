"use client"

import {
  Bell,
  FileText,
  FolderClosed,
  LayoutGrid,
  Link,
  Plus,
  Table,
  X,
} from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  type ComponentType,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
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

const SPRING_FOLDER = {
  type: "spring",
  stiffness: 300,
  damping: 32,
  mass: 0.9,
} as const

export type BloomMenuItem = {
  /** Text under the icon. Also the item's key and the value sent to `onSelect`. */
  label: string
  /** Icon component drawn above the label. */
  icon: ComponentType<{ className?: string }>
}

const DEFAULT_ITEMS: BloomMenuItem[] = [
  { label: "Doc", icon: FileText },
  { label: "Board", icon: LayoutGrid },
  { label: "Table", icon: Table },
  { label: "Folder", icon: FolderClosed },
  { label: "Reminder", icon: Bell },
  { label: "Link", icon: Link },
]

export const bloomMenuMessages = {
  create: "Create",
  close: "Close menu",
  doc: "Doc",
  board: "Board",
  table: "Table",
  folder: "Folder",
  reminder: "Reminder",
  link: "Link",
}

export type BloomMenuMessages = typeof bloomMenuMessages

const ITEM_MESSAGE: Record<string, keyof BloomMenuMessages> = {
  Doc: "doc",
  Board: "board",
  Table: "table",
  Folder: "folder",
  Reminder: "reminder",
  Link: "link",
}

export interface BloomMenuProps {
  /** Grid items, each with a label and icon. Defaults to 6 create actions. */
  items?: BloomMenuItem[]
  /** Called with the item's label when an item is picked. The menu then closes. */
  onSelect?: (label: string) => void
  /** Override any built-in string. */
  labels?: Partial<BloomMenuMessages>
  /** Classes merged onto the root element. */
  className?: string
}

type DismissReason = "escape" | "pointer"

function useDismiss(
  open: boolean,
  onDismiss: (reason: DismissReason) => void,
  ref: RefObject<HTMLElement | null>
) {
  const dismissRef = useRef(onDismiss)
  useLayoutEffect(() => {
    dismissRef.current = onDismiss
  })

  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      dismissRef.current("escape")
    }

    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (!target || ref.current?.contains(target)) return
      dismissRef.current("pointer")
    }

    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onPointer, true)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onPointer, true)
    }
  }, [open, ref])
}

function useOnOpen(open: boolean, start: () => void) {
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) start()
  }
}

function useRowCursor(rows: readonly { id: string }[]) {
  const [cursorId, setCursorId] = useState<string | null>(null)
  const cursorRow =
    cursorId === null ? -1 : rows.findIndex((row) => row.id === cursorId)

  if (cursorId !== null && cursorRow < 0) {
    setCursorId(null)
  }

  const moveTo = useCallback((id: string | null) => {
    setCursorId(id)
  }, [])

  return { activeIndex: cursorRow < 0 ? 0 : cursorRow, moveTo }
}

/**
 * A pill trigger that blooms outward from its center into a 3-column action
 * grid via shared layout morph, iris clip-path reveal, radial stagger, and
 * full roving-tabindex keyboard grid navigation.
 */
export function BloomMenu({
  items = DEFAULT_ITEMS,
  onSelect,
  labels,
  className,
}: BloomMenuProps) {
  const t = useCallback(
    (key: keyof BloomMenuMessages) => labels?.[key] ?? bloomMenuMessages[key],
    [labels]
  )

  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion() ?? false
  const layoutId = useId()
  const menuId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef(new Map<string, HTMLButtonElement>())
  const restoreFocus = useRef(false)

  const rows = useMemo(
    () => items.map((item) => ({ id: item.label })),
    [items]
  )
  const { activeIndex, moveTo } = useRowCursor(rows)
  useOnOpen(open, () => moveTo(null))
  const activeId = rows[activeIndex]?.id

  const close = useCallback((returnFocus: boolean) => {
    if (returnFocus && ref.current?.contains(document.activeElement)) {
      restoreFocus.current = true
    }
    setOpen(false)
  }, [])

  useEffect(() => {
    if (open) {
      if (activeId !== undefined) {
        itemRefs.current.get(activeId)?.focus({ preventScroll: true })
      }
      return
    }
    if (!restoreFocus.current) return
    restoreFocus.current = false
    triggerRef.current?.focus()
  }, [open, activeId])

  const COLS = 3
  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = rows.length - 1
    const step: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: COLS,
      ArrowUp: -COLS,
    }
    let next: number | null = null
    if (event.key in step) {
      const target = activeIndex + step[event.key]
      next = target < 0 || target > last ? activeIndex : target
    } else if (event.key === "Home") {
      next = 0
    } else if (event.key === "End") {
      next = last
    }
    if (next === null) return
    event.preventDefault()
    moveTo(rows[next].id)
  }

  const dismiss = useCallback(
    (reason: DismissReason) =>
      reason === "escape" ? close(true) : setOpen(false),
    [close]
  )
  useDismiss(open, dismiss, ref)

  const morph = reduce ? { duration: 0.15 } : SPRING_FOLDER

  return (
    <div
      data-slot="bloom-menu"
      ref={ref}
      className={cn("relative inline-flex", className)}
    >
      {/* Spacer fixes the anchor to the trigger size */}
      <div className="h-11 w-36" aria-hidden="true" />

      {/* Centering box sized to the open panel and centered on the trigger so
          the morph grows outward in every direction. */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 grid h-[300px] w-[min(86vw,420px)] -translate-x-1/2 -translate-y-1/2 place-items-center [&>*]:pointer-events-auto">
        <AnimatePresence initial={false} mode="popLayout">
          {open ? (
            <motion.div
              key="panel"
              layoutId={layoutId}
              transition={morph}
              onBlur={(event) => {
                const next = event.relatedTarget
                if (next instanceof Node && !ref.current?.contains(next)) {
                  close(false)
                }
              }}
              style={{ borderRadius: 24 }}
              className="w-[min(86vw,420px)] overflow-hidden border border-border bg-card shadow-lg"
            >
              <motion.div
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: reduce ? 0 : 0.12, duration: 0.2 }}
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span
                    id={`${menuId}-label`}
                    className="text-sm font-medium text-muted-foreground"
                  >
                    {t("create")}
                  </span>
                  <button
                    type="button"
                    onClick={() => close(true)}
                    aria-label={t("close")}
                    className="cursor-pointer rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <motion.div
                  initial={
                    reduce ? false : { clipPath: "inset(45% 34% 45% 34%)" }
                  }
                  animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  transition={{
                    delay: reduce ? 0 : 0.08,
                    duration: 0.45,
                    ease: EASE_OUT,
                  }}
                  id={menuId}
                  role="menu"
                  aria-labelledby={`${menuId}-label`}
                  onKeyDown={onGridKeyDown}
                  className="grid grid-cols-3"
                >
                  {items.map((item, i) => {
                    const cols = 3
                    const rowCount = Math.ceil(items.length / cols)
                    const col = i % cols
                    const row = Math.floor(i / cols)
                    const dist = Math.hypot(
                      col - (cols - 1) / 2,
                      row - (rowCount - 1) / 2
                    )
                    const messageKey = ITEM_MESSAGE[item.label]
                    return (
                      <button
                        key={item.label}
                        ref={(node) => {
                          if (node) itemRefs.current.set(item.label, node)
                          else itemRefs.current.delete(item.label)
                        }}
                        type="button"
                        role="menuitem"
                        tabIndex={item.label === activeId ? 0 : -1}
                        onFocus={() => moveTo(item.label)}
                        onClick={() => {
                          onSelect?.(item.label)
                          close(true)
                        }}
                        className={cn(
                          "flex cursor-pointer items-center justify-center px-3 py-6 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:bg-muted/60 focus-visible:text-foreground",
                          col !== cols - 1 && "border-r border-border",
                          row < rowCount - 1 && "border-b border-border"
                        )}
                      >
                        <motion.span
                          initial={
                            reduce
                              ? { opacity: 0 }
                              : {
                                  opacity: 0,
                                  scale: 0.85,
                                  filter: "blur(6px)",
                                }
                          }
                          animate={{
                            opacity: 1,
                            scale: 1,
                            filter: "blur(0px)",
                          }}
                          transition={{
                            ...SPRING_SWAP,
                            delay: reduce ? 0 : 0.1 + dist * 0.07,
                          }}
                          className="flex flex-col items-center gap-2"
                        >
                          <item.icon className="h-5 w-5" />
                          <span className="text-sm font-medium">
                            {items === DEFAULT_ITEMS && messageKey
                              ? t(messageKey)
                              : item.label}
                          </span>
                        </motion.span>
                      </button>
                    )
                  })}
                </motion.div>
              </motion.div>
            </motion.div>
          ) : (
            <motion.button
              key="trigger"
              ref={triggerRef}
              type="button"
              layoutId={layoutId}
              transition={morph}
              style={{ borderRadius: 22 }}
              onClick={() => setOpen(true)}
              aria-haspopup="menu"
              aria-expanded={open}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault()
                  setOpen(true)
                }
              }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              className="inline-flex h-11 w-36 cursor-pointer items-center justify-center border border-border bg-card text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <motion.span
                layout
                className="inline-flex items-center gap-2 whitespace-nowrap"
              >
                {t("create")}
                <Plus className="h-4 w-4" />
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
