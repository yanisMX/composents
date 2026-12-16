"use client"

import * as React from "react"
import { ChevronRight, File, Folder, FolderOpen } from "lucide-react"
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
const ROW_ENTER = { duration: 0.22, ease: EASE_OUT } as const
const BRANCH_DRAW = { duration: 0.3, ease: EASE_OUT } as const

interface FileTreeNode {
  value: string
  name: string
  type: "file" | "folder"
  children?: FileTreeNode[]
  icon?: React.ReactNode
  disabled?: boolean
  className?: string
}

interface FlatFileTreeRow {
  item: FileTreeNode
  depth: number
  parentId: string | null
  position: number
  setSize: number
}

export interface FileTreeFolderProps {
  /** Unique id used for selection and `expandedIds`. */
  value: string
  /** Display name on the row. */
  name: string
  /** Optional custom icon replacing the default folder icon. */
  icon?: React.ReactNode
  /** Prevent selecting and expanding the folder. */
  disabled?: boolean
  children?: React.ReactNode
  className?: string
}

export interface FileTreeFileProps {
  /** Unique id passed to `onValueChange` when selected. */
  value: string
  /** Display name on the row. */
  name: string
  /** Optional custom icon replacing the default file icon. */
  icon?: React.ReactNode
  /** Prevent selecting the file. */
  disabled?: boolean
  className?: string
}

export interface FileTreeProps {
  children: React.ReactNode
  /** Controlled selected row value. */
  value?: string | null
  /** Initial selected row value when uncontrolled. */
  defaultValue?: string | null
  /** Called when a file or folder is selected. */
  onValueChange?: (value: string) => void
  /** Controlled expanded folder ids. */
  expandedIds?: string[]
  /** Initial expanded folder ids when uncontrolled. */
  defaultExpandedIds?: string[]
  /** Called when folders are expanded or collapsed. */
  onExpandedChange?: (expandedIds: string[]) => void
  /** Accessible name for the tree. Default: "Files" */
  ariaLabel?: string
  /** Left padding per nesting level in pixels. Default: 18 */
  indent?: number
  className?: string
}

export function FileTreeFolder(_props: FileTreeFolderProps) {
  return null
}

export function FileTreeFile(_props: FileTreeFileProps) {
  return null
}

function itemsFromChildren(children: React.ReactNode): FileTreeNode[] {
  const items: FileTreeNode[] = []

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return

    if (child.type === React.Fragment) {
      const props = child.props as { children?: React.ReactNode }
      items.push(...itemsFromChildren(props.children))
      return
    }

    if (child.type === FileTreeFolder) {
      const props = child.props as FileTreeFolderProps
      items.push({
        value: props.value,
        name: props.name,
        type: "folder",
        icon: props.icon,
        disabled: props.disabled,
        className: props.className,
        children: itemsFromChildren(props.children),
      })
      return
    }

    if (child.type === FileTreeFile) {
      const props = child.props as FileTreeFileProps
      items.push({
        value: props.value,
        name: props.name,
        type: "file",
        icon: props.icon,
        disabled: props.disabled,
        className: props.className,
      })
    }
  })

  return items
}

function flattenItems(
  items: FileTreeNode[],
  expanded: ReadonlySet<string>,
  depth = 0,
  parentId: string | null = null
): FlatFileTreeRow[] {
  return items.flatMap((item, index) => {
    const row: FlatFileTreeRow = {
      item,
      depth,
      parentId,
      position: index + 1,
      setSize: items.length,
    }

    if (
      item.type !== "folder" ||
      !expanded.has(item.value) ||
      !item.children?.length
    ) {
      return [row]
    }

    return [
      row,
      ...flattenItems(item.children, expanded, depth + 1, item.value),
    ]
  })
}

function DefaultIcon({
  item,
  open,
  reduce,
}: {
  item: FileTreeNode
  open: boolean
  reduce: boolean
}) {
  if (item.type === "file") return <File className="size-4" />
  if (reduce) {
    return open ? (
      <FolderOpen className="size-4" />
    ) : (
      <Folder className="size-4" />
    )
  }

  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={open ? "open" : "closed"}
        initial={{ opacity: 0, scale: 0.75, rotate: open ? -8 : 8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        exit={{ opacity: 0, scale: 0.75, rotate: open ? 8 : -8 }}
        transition={SPRING_SWAP}
        className="absolute inset-0 grid place-items-center"
      >
        {open ? (
          <FolderOpen className="size-4" />
        ) : (
          <Folder className="size-4" />
        )}
      </motion.span>
    </AnimatePresence>
  )
}

export function FileTree({
  children,
  value,
  defaultValue = null,
  onValueChange,
  expandedIds,
  defaultExpandedIds = [],
  onExpandedChange,
  ariaLabel = "Files",
  indent = 18,
  className,
}: FileTreeProps) {
  const uid = React.useId()
  const reduce = useReducedMotion() ?? false
  const [internalValue, setInternalValue] = React.useState(defaultValue)
  const [internalExpandedIds, setInternalExpandedIds] =
    React.useState(defaultExpandedIds)
  const [focusedId, setFocusedId] = React.useState<string | null>(
    value ?? defaultValue
  )
  const [hoveredId, setHoveredId] = React.useState<string | null>(null)
  const rowRefs = React.useRef(new Map<string, HTMLButtonElement>())

  const selectedId = value === undefined ? internalValue : value
  const currentExpandedIds = expandedIds ?? internalExpandedIds
  const expanded = React.useMemo(
    () => new Set(currentExpandedIds),
    [currentExpandedIds]
  )
  const items = React.useMemo(() => itemsFromChildren(children), [children])
  const rows = React.useMemo(
    () => flattenItems(items, expanded),
    [expanded, items]
  )

  const focusedRow =
    focusedId !== null && rows.some(({ item }) => item.value === focusedId)
      ? focusedId
      : (rows[0]?.item.value ?? null)

  React.useEffect(() => {
    if (focusedId !== focusedRow) setFocusedId(focusedRow)
  }, [focusedId, focusedRow])

  const focusRow = React.useCallback((id: string) => {
    setFocusedId(id)
    const row = rowRefs.current.get(id)
    if (row) row.focus()
    else requestAnimationFrame(() => rowRefs.current.get(id)?.focus())
  }, [])

  const selectItem = React.useCallback(
    (item: FileTreeNode) => {
      if (item.disabled) return
      if (value === undefined) setInternalValue(item.value)
      onValueChange?.(item.value)
    },
    [onValueChange, value]
  )

  const setExpanded = React.useCallback(
    (next: string[]) => {
      if (expandedIds === undefined) setInternalExpandedIds(next)
      onExpandedChange?.(next)
    },
    [expandedIds, onExpandedChange]
  )

  const toggleFolder = React.useCallback(
    (id: string) => {
      const next = new Set(currentExpandedIds)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      setExpanded(Array.from(next))
    },
    [currentExpandedIds, setExpanded]
  )

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, row: FlatFileTreeRow) => {
      const index = rows.findIndex(({ item }) => item.value === row.item.value)
      const previous = rows[index - 1]
      const next = rows[index + 1]
      const isFolder = row.item.type === "folder"
      const isOpen = expanded.has(row.item.value)

      if (event.key === "ArrowDown" && next) {
        event.preventDefault()
        focusRow(next.item.value)
      } else if (event.key === "ArrowUp" && previous) {
        event.preventDefault()
        focusRow(previous.item.value)
      } else if (event.key === "Home" && rows[0]) {
        event.preventDefault()
        focusRow(rows[0].item.value)
      } else if (event.key === "End" && rows.at(-1)) {
        event.preventDefault()
        focusRow(rows.at(-1)?.item.value ?? row.item.value)
      } else if (event.key === "ArrowRight" && isFolder) {
        event.preventDefault()
        if (!isOpen && !row.item.disabled) toggleFolder(row.item.value)
        else if (next?.parentId === row.item.value) focusRow(next.item.value)
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        if (isFolder && isOpen && !row.item.disabled) {
          toggleFolder(row.item.value)
        } else if (row.parentId) {
          focusRow(row.parentId)
        }
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        if (row.item.disabled) return
        selectItem(row.item)
        if (isFolder) toggleFolder(row.item.value)
      }
    },
    [expanded, focusRow, rows, selectItem, toggleFolder]
  )

  return (
    <motion.div
      data-slot="file-tree"
      layoutRoot
      role="tree"
      aria-label={ariaLabel}
      aria-multiselectable="false"
      onMouseLeave={() => setHoveredId(null)}
      className={cn(
        "flex w-full min-w-0 flex-col rounded-2xl border border-border bg-card p-2",
        className
      )}
    >
      {rows.map((row) => {
        const isFolder = row.item.type === "folder"
        const isOpen = isFolder && expanded.has(row.item.value)
        const isSelected = selectedId === row.item.value
        const isHovered = hoveredId === row.item.value

        return (
          <motion.div
            layout={reduce ? false : "position"}
            key={row.item.value}
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{
              opacity: row.item.disabled ? 0.42 : 1,
              y: 0,
              transition: reduce
                ? { duration: 0 }
                : {
                    ...ROW_ENTER,
                    delay: Math.min(row.position * 0.025, 0.1),
                  },
            }}
            transition={reduce ? { duration: 0 } : SPRING_LAYOUT}
            onMouseEnter={() => setHoveredId(row.item.value)}
            className="relative"
          >
            {isHovered && !isSelected ? (
              <motion.span
                layoutId={`file-tree-hover-${uid}`}
                aria-hidden="true"
                transition={reduce ? { duration: 0 } : SPRING_LAYOUT}
                className="pointer-events-none absolute inset-0 rounded-xl bg-muted/70"
              />
            ) : null}

            {isSelected ? (
              <motion.span
                layoutId={`file-tree-selected-${uid}`}
                aria-hidden="true"
                transition={reduce ? { duration: 0 } : SPRING_LAYOUT}
                className="pointer-events-none absolute inset-0 rounded-xl bg-brand/12 ring-1 ring-brand/25"
              />
            ) : null}

            <button
              ref={(node) => {
                if (node) rowRefs.current.set(row.item.value, node)
                else rowRefs.current.delete(row.item.value)
              }}
              type="button"
              role="treeitem"
              aria-level={row.depth + 1}
              aria-posinset={row.position}
              aria-setsize={row.setSize}
              aria-selected={isSelected}
              aria-expanded={isFolder ? isOpen : undefined}
              aria-disabled={row.item.disabled || undefined}
              tabIndex={focusedRow === row.item.value ? 0 : -1}
              onFocus={() => setFocusedId(row.item.value)}
              onKeyDown={(event) => handleKeyDown(event, row)}
              onClick={() => {
                if (row.item.disabled) return
                selectItem(row.item)
                if (isFolder) toggleFolder(row.item.value)
              }}
              className={cn(
                "group/file-tree relative z-10 flex h-9 w-full cursor-pointer items-center gap-2 overflow-hidden rounded-xl pr-3 text-left text-sm text-muted-foreground outline-none",
                "transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                "aria-disabled:cursor-not-allowed",
                isSelected && "font-medium text-foreground",
                row.item.className
              )}
              style={{ paddingLeft: 10 + row.depth * indent }}
            >
              {row.depth > 0 ? (
                <motion.span
                  aria-hidden="true"
                  initial={reduce ? false : { opacity: 0, scaleY: 0 }}
                  animate={{ opacity: 1, scaleY: 1 }}
                  transition={reduce ? { duration: 0 } : BRANCH_DRAW}
                  className="absolute top-0 bottom-0 w-px origin-top bg-border/80"
                  style={{ left: 18 + (row.depth - 1) * indent }}
                />
              ) : null}

              <motion.span
                aria-hidden="true"
                animate={{ rotate: isOpen ? 90 : 0 }}
                transition={reduce ? { duration: 0 } : SPRING_SWAP}
                className={cn(
                  "relative z-10 grid size-4 shrink-0 place-items-center",
                  !isFolder && "opacity-0"
                )}
              >
                <ChevronRight className="size-3.5" />
              </motion.span>

              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 grid size-4 shrink-0 place-items-center text-muted-foreground transition-colors group-hover/file-tree:text-foreground",
                  isFolder && isOpen && "text-brand",
                  isSelected && "text-brand"
                )}
              >
                {row.item.icon ?? (
                  <DefaultIcon item={row.item} open={isOpen} reduce={reduce} />
                )}
              </span>

              <span className="relative z-10 min-w-0 flex-1 truncate">
                {row.item.name}
              </span>
            </button>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
