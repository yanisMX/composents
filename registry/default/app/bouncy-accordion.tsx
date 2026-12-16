"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { motion, useReducedMotion, type Transition } from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const

export type BouncyAccordionItem = {
  /** Unique key, used as the accordion's open value. */
  id: string
  /** Text on the trigger row, cut off with an ellipsis when long. */
  title: React.ReactNode
  /** Body revealed when the row opens. Without it the row has no panel. */
  description?: React.ReactNode
  /** Icon shown before the title. Omitted when not set. */
  icon?: React.ReactNode
  /** Dims the row and blocks its trigger. */
  disabled?: boolean
}

export type BouncyAccordionClassNames = {
  /** Classes for the outer wrapper. */
  root?: string
  /** Classes for each row's card. */
  item?: string
  /** Classes for each row's trigger button. */
  trigger?: string
  /** Classes for the icon wrapper in the trigger. */
  icon?: string
  /** Classes for the title in the trigger. */
  title?: string
  /** Classes for the chevron that turns when the row opens. */
  chevron?: string
  /** Classes for the collapsible panel. */
  content?: string
  /** Classes for the description text inside the panel. */
  description?: string
}

export interface BouncyAccordionProps {
  /** Rows to render, each with an id, title and optional description. */
  items: BouncyAccordionItem[]
  /** Id of the open item, or null for none, for controlled use. */
  value?: string | null
  /** Id of the item open at first when uncontrolled. Default: null */
  defaultValue?: string | null
  /** Called with the open item's id, or null when all close. */
  onValueChange?: (value: string | null) => void
  /** Lets the open item close when its trigger is pressed again. Default: true */
  collapsible?: boolean
  /** Classes merged onto the root element. */
  className?: string
  /** Classes for the root, items, triggers, icons, titles, chevrons and content. */
  classNames?: BouncyAccordionClassNames
}

const ROW_TRANSITION: Transition = {
  type: "spring",
  duration: 0.55,
  bounce: 0.38,
}

const CONTENT_OPEN_TRANSITION: Transition = {
  type: "spring",
  duration: 0.58,
  bounce: 0.32,
}

const CLOSE_TRANSITION: Transition = {
  type: "spring",
  duration: 0.55,
  bounce: 0.38,
}

const DESCRIPTION_TRANSITION: Transition = {
  duration: 0.18,
  ease: EASE_OUT,
}

const CHEVRON_TRANSITION: Transition = {
  type: "spring",
  duration: 0.42,
  bounce: 0.28,
}

function useControllableAccordionValue({
  value,
  defaultValue,
  onValueChange,
}: {
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
}) {
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? null)
  const isControlled = value !== undefined
  const currentValue = isControlled ? value : internalValue

  const setValue = React.useCallback(
    (next: string | null) => {
      if (!isControlled) {
        setInternalValue(next)
      }
      onValueChange?.(next)
    },
    [isControlled, onValueChange]
  )

  return [currentValue, setValue] as const
}

function BouncyAccordionRow({
  item,
  open,
  startsGroup,
  endsGroup,
  separatedFromPrevious,
  contentId,
  triggerId,
  reduce,
  closing,
  classNames,
  onToggle,
}: {
  item: BouncyAccordionItem
  open: boolean
  closing: boolean
  startsGroup: boolean
  endsGroup: boolean
  separatedFromPrevious: boolean
  contentId: string
  triggerId: string
  reduce: boolean
  classNames?: BouncyAccordionClassNames
  onToggle: () => void
}) {
  const contentRef = React.useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = React.useState(0)

  React.useLayoutEffect(() => {
    const node = contentRef.current
    if (!node) return

    const updateHeight = () => {
      setContentHeight(node.offsetHeight)
    }

    updateHeight()

    const observer = new ResizeObserver(updateHeight)
    observer.observe(node)

    return () => {
      observer.disconnect()
    }
  }, [])

  const rowTransition = reduce
    ? { duration: 0 }
    : closing
      ? CLOSE_TRANSITION
      : ROW_TRANSITION
  const contentTransition = reduce
    ? { duration: 0 }
    : open
      ? CONTENT_OPEN_TRANSITION
      : CLOSE_TRANSITION

  return (
    <motion.div
      layout={reduce ? false : "position"}
      initial={false}
      style={{ marginTop: separatedFromPrevious ? 12 : 0 }}
      transition={rowTransition}
    >
      <motion.div
        layout={!reduce}
        data-state={open ? "open" : "closed"}
        initial={false}
        animate={{
          borderTopLeftRadius: startsGroup ? 28 : 0,
          borderTopRightRadius: startsGroup ? 28 : 0,
          borderBottomLeftRadius: endsGroup ? 28 : 0,
          borderBottomRightRadius: endsGroup ? 28 : 0,
        }}
        transition={
          reduce ? { duration: 0 } : { ...ROW_TRANSITION, layout: contentTransition }
        }
        className={cn(
          "overflow-hidden bg-card text-card-foreground ring-1 ring-inset ring-border/70",
          item.disabled && "opacity-50",
          classNames?.item
        )}
      >
        <motion.button
          layout={!reduce}
          transition={reduce ? { duration: 0 } : { layout: contentTransition }}
          id={triggerId}
          type="button"
          disabled={item.disabled}
          aria-expanded={open}
          aria-controls={contentId}
          onClick={onToggle}
          className={cn(
            "flex min-h-[54px] w-full items-center gap-4 px-5 text-left outline-none transition-colors",
            "rounded-[14px] focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
            "disabled:pointer-events-none",
            classNames?.trigger
          )}
        >
          {item.icon ? (
            <span
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center text-muted-foreground",
                classNames?.icon
              )}
            >
              {item.icon}
            </span>
          ) : null}
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-base font-medium text-foreground",
              classNames?.title
            )}
          >
            {item.title}
          </span>
          <motion.span
            aria-hidden="true"
            animate={{ rotate: open ? 180 : 0 }}
            transition={reduce ? { duration: 0 } : CHEVRON_TRANSITION}
            className={cn(
              "grid h-6 w-6 shrink-0 place-items-center text-muted-foreground",
              classNames?.chevron
            )}
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </motion.button>

        <motion.section
          layout={!reduce}
          id={contentId}
          aria-labelledby={triggerId}
          aria-hidden={!open}
          inert={!open}
          initial={false}
          style={{
            height: item.description ? (open ? contentHeight || "auto" : 1) : 0,
            originY: 0,
          }}
          transition={contentTransition}
          className={cn("overflow-hidden", classNames?.content)}
        >
          <motion.div
            ref={contentRef}
            layout={!reduce}
            animate={{
              opacity: open ? 1 : 0,
            }}
            transition={
              reduce
                ? { duration: 0 }
                : { ...DESCRIPTION_TRANSITION, layout: contentTransition }
            }
            className="px-5 pb-5"
          >
            <div
              className={cn(
                "text-sm leading-6 text-muted-foreground",
                classNames?.description
              )}
            >
              {item.description}
            </div>
          </motion.div>
        </motion.section>
      </motion.div>
    </motion.div>
  )
}

export function BouncyAccordion({
  items,
  value,
  defaultValue = null,
  onValueChange,
  collapsible = true,
  className,
  classNames,
}: BouncyAccordionProps) {
  const reduce = useReducedMotion() ?? false
  const baseId = React.useId()
  const [activeValue, setActiveValue] = useControllableAccordionValue({
    value,
    defaultValue,
    onValueChange,
  })
  const activeIndex = items.findIndex((item) => item.id === activeValue)

  const [previousValue, setPreviousValue] = React.useState(activeValue)
  const [closedValue, setClosedValue] = React.useState<string | null>(null)
  if (previousValue !== activeValue) {
    setPreviousValue(activeValue)
    setClosedValue(previousValue)
  }
  const closedIndex = items.findIndex((item) => item.id === closedValue)

  const toggleItem = React.useCallback(
    (id: string) => {
      if (activeValue === id) {
        if (collapsible) {
          setActiveValue(null)
        }
        return
      }
      setActiveValue(id)
    },
    [activeValue, collapsible, setActiveValue]
  )

  return (
    <div
      data-slot="bouncy-accordion"
      className={cn("w-full", className, classNames?.root)}
    >
      {items.map((item, index) => {
        const open = activeValue === item.id
        const previousIsOpen = activeIndex === index - 1
        const nextIsOpen = activeIndex === index + 1
        const startsGroup = open || index === 0 || previousIsOpen
        const endsGroup = open || index === items.length - 1 || nextIsOpen
        const separatedFromPrevious = index > 0 && (open || previousIsOpen)
        const contentId = `${baseId}-${item.id}-content`
        const triggerId = `${baseId}-${item.id}-trigger`

        return (
          <BouncyAccordionRow
            key={item.id}
            item={item}
            open={open}
            startsGroup={startsGroup}
            endsGroup={endsGroup}
            separatedFromPrevious={separatedFromPrevious}
            contentId={contentId}
            triggerId={triggerId}
            reduce={reduce}
            closing={closedIndex !== -1 && index >= closedIndex}
            classNames={classNames}
            onToggle={() => toggleItem(item.id)}
          />
        )
      })}
    </div>
  )
}
