"use client"

import * as React from "react"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const

interface PresenceGateRenderProps {
  isPresent: boolean
  gate: {
    inert: boolean
    style: { pointerEvents: "auto" | "none" }
  }
}

function PresenceGate({
  children,
}: {
  children: (props: PresenceGateRenderProps) => React.ReactNode
}) {
  const isPresent = useIsPresent()

  return children({
    isPresent,
    gate: {
      inert: !isPresent,
      style: { pointerEvents: isPresent ? "auto" : "none" },
    },
  })
}

export const paginationMessages = {
  label: "Pagination",
  previous: "Previous page",
  next: "Next page",
  back: "Back {count} pages",
  forward: "Forward {count} pages",
  page: "Page {page}",
}

export type PaginationMessages = typeof paginationMessages

function formatMessage(
  template: string,
  values?: Record<string, string | number>
) {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`
  )
}

type PaginationItem = number | "ellipsis-start" | "ellipsis-end"

/**
 * Computes visible pages with fixed slot count so row width stays stable
 * while paging through results.
 */
export function paginationRange(
  page: number,
  totalPages: number,
  siblings = 1,
  boundaries = 1
): PaginationItem[] {
  const range = (start: number, end: number) =>
    Array.from(
      { length: Math.max(0, end - start + 1) },
      (_, index) => start + index
    )
  const slots = boundaries * 2 + siblings * 2 + 3
  if (totalPages <= slots) return range(1, totalPages)

  const left = Math.max(page - siblings, boundaries)
  const right = Math.min(page + siblings, totalPages - boundaries)
  const showStart = left > boundaries + 2
  const showEnd = right < totalPages - (boundaries + 1)

  if (!showStart && showEnd) {
    return [
      ...range(1, siblings * 2 + boundaries + 2),
      "ellipsis-end",
      ...range(totalPages - boundaries + 1, totalPages),
    ]
  }
  if (showStart && !showEnd) {
    return [
      ...range(1, boundaries),
      "ellipsis-start",
      ...range(totalPages - (boundaries + 1 + siblings * 2), totalPages),
    ]
  }
  return [
    ...range(1, boundaries),
    "ellipsis-start",
    ...range(left, right),
    "ellipsis-end",
    ...range(totalPages - boundaries + 1, totalPages),
  ]
}

export interface PaginationProps
  extends Omit<React.ComponentPropsWithRef<"nav">, "onChange" | "children"> {
  /** Number of pages, starting from 1. */
  totalPages: number
  /** The current page, 1-based, for controlled use. */
  page?: number
  /** The initial page when uncontrolled. Default: 1 */
  defaultPage?: number
  /** Called with the new page number when a control is pressed. */
  onPageChange?: (page: number) => void
  /** Pages shown either side of the current one. Default: 1 */
  siblings?: number
  /** Pages always shown at each end. Default: 1 */
  boundaries?: number
  /** Pages an ellipsis jumps when pressed. Default: 5 */
  jump?: number
  /** Render pages as links while still calling `onPageChange`. */
  getHref?: (page: number) => string
  /** Render a custom router link, spreading the provided anchor props onto it. */
  renderLink?: (props: React.ComponentPropsWithRef<"a">) => React.ReactElement
  /** Override any built-in string. `{count}` fills `back`/`forward`, `{page}` fills `page`. */
  labels?: Partial<PaginationMessages>
}

const CONTROL =
  "relative inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-sm tabular-nums sm:h-9 sm:min-w-9 outline-none transition-[color,background-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.94] motion-reduce:active:scale-100"

export function Pagination({
  totalPages,
  page,
  defaultPage = 1,
  onPageChange,
  siblings = 1,
  boundaries = 1,
  jump = 5,
  getHref,
  renderLink,
  className,
  "aria-label": ariaLabel,
  labels,
  ...props
}: PaginationProps) {
  const messages = { ...paginationMessages, ...labels }
  const id = React.useId()
  const reduce = useReducedMotion() ?? false
  const total = Math.max(1, Math.floor(totalPages))
  const clamp = (value: number) =>
    Math.min(total, Math.max(1, Math.round(value)))
  const [internal, setInternal] = React.useState(() => clamp(defaultPage))
  const current = clamp(page ?? internal)

  const go = (next: number) => {
    const target = clamp(next)
    if (target === current) return
    if (page === undefined) setInternal(target)
    onPageChange?.(target)
  }

  const control = (
    target: number,
    {
      label,
      current: isCurrent = false,
      disabled = false,
      className: controlClass,
      children,
      gate,
    }: {
      label: string
      current?: boolean
      disabled?: boolean
      className?: string
      children: React.ReactNode
      gate?: PresenceGateRenderProps["gate"]
    }
  ) => {
    const shared = {
      ...gate,
      "aria-label": label,
      "aria-current": isCurrent ? ("page" as const) : undefined,
      className: cn(CONTROL, controlClass),
      children,
    }
    if (getHref && !disabled) {
      const linkProps: React.ComponentPropsWithRef<"a"> = {
        ...shared,
        href: getHref(target),
        onClick: (event) => {
          if (
            event.defaultPrevented ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return
          }
          go(target)
        },
      }
      return renderLink ? renderLink(linkProps) : <a {...linkProps} />
    }
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => go(target)}
        {...shared}
      />
    )
  }

  const items = paginationRange(current, total, siblings, boundaries)
  const fade = { duration: reduce ? 0.12 : 0.16, ease: EASE_OUT }

  return (
    <nav
      data-slot="pagination"
      {...props}
      aria-label={ariaLabel ?? messages.label}
      className={cn("flex", className)}
    >
      <LayoutGroup id={id}>
        <ul className="relative flex items-center gap-0.5 sm:gap-1">
          <li>
            {control(current - 1, {
              label: messages.previous,
              disabled: current === 1,
              className:
                "text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
              children: <ChevronLeft aria-hidden="true" className="size-4" />,
            })}
          </li>
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((item) => {
              if (typeof item !== "number") {
                const back = item === "ellipsis-start"
                const Chevrons = back ? ChevronsLeft : ChevronsRight
                return (
                  <motion.li
                    key={item}
                    layout={reduce ? false : "position"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: fade }}
                    transition={{ layout: SPRING_LAYOUT, opacity: fade }}
                  >
                    <PresenceGate>
                      {({ gate }) =>
                        control(current + (back ? -jump : jump), {
                          gate,
                          label: formatMessage(
                            back ? messages.back : messages.forward,
                            { count: jump }
                          ),
                          className:
                            "group text-muted-foreground hover:text-foreground",
                          children: (
                            <>
                              <span
                                aria-hidden="true"
                                className="transition-[opacity,transform] duration-150 ease-out group-hover:scale-75 group-hover:opacity-0 group-focus-visible:scale-75 group-focus-visible:opacity-0 motion-reduce:transform-none"
                              >
                                …
                              </span>
                              <Chevrons
                                aria-hidden="true"
                                className="absolute size-4 scale-75 opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 motion-reduce:transform-none"
                              />
                            </>
                          ),
                        })
                      }
                    </PresenceGate>
                  </motion.li>
                )
              }
              const isCurrent = item === current
              return (
                <motion.li
                  key={item}
                  layout={reduce ? false : "position"}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{
                    opacity: 0,
                    scale: reduce ? 1 : 0.8,
                    transition: fade,
                  }}
                  transition={{
                    layout: SPRING_LAYOUT,
                    opacity: fade,
                    scale: SPRING_LAYOUT,
                  }}
                >
                  <PresenceGate>
                    {({ gate }) =>
                      control(item, {
                        gate,
                        label: formatMessage(messages.page, { page: item }),
                        current: isCurrent,
                        className: isCurrent
                          ? "font-medium text-primary-foreground"
                          : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
                        children: (
                          <>
                            {isCurrent ? (
                              <motion.span
                                aria-hidden="true"
                                layoutId={
                                  reduce ? undefined : "pagination-current"
                                }
                                transition={SPRING_LAYOUT}
                                className="absolute inset-0 rounded-full bg-primary"
                              />
                            ) : null}
                            <span className="relative">{item}</span>
                          </>
                        ),
                      })
                    }
                  </PresenceGate>
                </motion.li>
              )
            })}
          </AnimatePresence>
          <li>
            {control(current + 1, {
              label: messages.next,
              disabled: current === total,
              className:
                "text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
              children: <ChevronRight aria-hidden="true" className="size-4" />,
            })}
          </li>
        </ul>
      </LayoutGroup>
    </nav>
  )
}
