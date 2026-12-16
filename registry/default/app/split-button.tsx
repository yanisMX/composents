"use client"

// Adapted from Arc UI (MIT License, https://uiarc.dev/components/split-button) — normalized for @composents

import {
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import type { ReactNode, RefObject } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react"
import type { TargetAndTransition } from "motion/react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

const motionTokens = {
  duration: {
    instant: 0.1,
    fast: 0.15,
    exit: 0.14,
    standard: 0.2,
    considered: 0.36,
  },
  ease: { enter: [0.16, 1, 0.3, 1], standard: [0.22, 1, 0.36, 1] },
  spring: {
    snappy: { type: "spring", visualDuration: 0.2, bounce: 0 },
    smooth: { type: "spring", visualDuration: 0.3, bounce: 0 },
    morph: { type: "spring", visualDuration: 0.3, bounce: 0 },
  },
  stagger: { char: 0.016, line: 0.08, item: 0.035 },
  blur: { subtle: 2, soft: 4 },
} as const

const styles = {
  group:
    "group/split inline-flex items-stretch rounded-lg border border-primary bg-primary text-primary-foreground transition-[scale] duration-200 has-[>[data-primary]:active:not(:disabled)]:scale-[.97] data-[variant=secondary]:rounded-full data-[variant=secondary]:border-border data-[variant=secondary]:bg-card data-[variant=secondary]:text-foreground motion-reduce:scale-100! motion-reduce:transition-none",
  primary:
    "relative inline-grid min-h-10 cursor-pointer place-items-center rounded-l-[calc(var(--radius-lg)-1px)] px-4 text-sm font-medium transition-[background-color,opacity] duration-150 outline-none hover:bg-primary-foreground/12 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring/60 active:bg-primary-foreground/20 disabled:cursor-not-allowed disabled:opacity-50 group-data-[variant=secondary]/split:min-h-9 group-data-[variant=secondary]/split:min-w-[142px] group-data-[variant=secondary]/split:rounded-l-full group-data-[variant=secondary]/split:px-3 group-data-[variant=secondary]/split:text-xs group-data-[variant=secondary]/split:hover:bg-muted group-data-[variant=secondary]/split:active:bg-accent motion-reduce:transition-none",
  primarySlot:
    "inline-flex min-w-0 items-center data-morphing:[clip-path:inset(-50%_-8px)]",
  primaryContent: "inline-flex shrink-0 items-center gap-2 whitespace-nowrap",
  mainIcon: "inline-grid shrink-0 place-items-center [&_svg]:size-4",
  iconPhase: "inline-flex items-center justify-center [grid-area:1/1]",
  glyphs: "relative inline-flex shrink-0 whitespace-pre",
  glyph: "inline-block",
  trigger:
    "group/trigger grid min-h-10 w-[38px] cursor-pointer place-items-center rounded-r-[calc(var(--radius-lg)-1px)] border-l border-primary-foreground/18 transition-[background-color,opacity] duration-150 outline-none hover:bg-primary-foreground/12 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring/60 active:bg-primary-foreground/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=open]:bg-primary-foreground/20 group-data-[variant=secondary]/split:min-h-9 group-data-[variant=secondary]/split:w-8 group-data-[variant=secondary]/split:rounded-r-full group-data-[variant=secondary]/split:border-border group-data-[variant=secondary]/split:hover:bg-muted group-data-[variant=secondary]/split:data-[state=open]:bg-accent motion-reduce:transition-none",
  chevron:
    "transition-[rotate] duration-200 group-data-[state=open]/trigger:rotate-180 motion-reduce:transition-none",
  srOnly: "sr-only",
} as const

export interface SplitButtonAction {
  label: string
  onSelect?: () => void
  disabled?: boolean
  destructive?: boolean
  icon?: ReactNode
}
export interface SplitButtonProps {
  label: string
  actions: SplitButtonAction[]
  onClick?: () => void
  disabled?: boolean
  icon?: ReactNode
  variant?: "primary" | "secondary"
  className?: string
}

const rest: TargetAndTransition = {
  opacity: 1,
  y: 0,
  scale: 1,
  filter: "blur(0px)",
}
const fadeIn: TargetAndTransition = { ...rest, opacity: 0 }
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
}
const glyphIn: TargetAndTransition = {
  opacity: 0,
  y: 5,
  filter: `blur(${motionTokens.blur.soft}px)`,
}
const glyphOut: TargetAndTransition = {
  opacity: 0,
  y: -4,
  filter: `blur(${motionTokens.blur.subtle}px)`,
  transition: {
    duration: motionTokens.duration.fast,
    ease: [...motionTokens.ease.standard],
  },
}
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: `blur(${motionTokens.blur.subtle}px)`,
}
const iconOut: TargetAndTransition = {
  ...iconIn,
  transition: {
    duration: motionTokens.duration.fast,
    ease: [...motionTokens.ease.standard],
  },
}
/** Scale rides the spring; opacity and blur tween so blur never overshoots below zero. */
const iconEnter = {
  ...motionTokens.spring.snappy,
  opacity: {
    duration: motionTokens.duration.fast,
    ease: [...motionTokens.ease.enter],
  },
  filter: {
    duration: motionTokens.duration.fast,
    ease: [...motionTokens.ease.enter],
  },
} as const

/** Names the icon element, so swapping Copy for Check morphs while a re-render of the same icon stays still. */
function iconKey(node: ReactNode): string {
  if (!isValidElement(node))
    return node == null || typeof node === "boolean" ? "" : String(node)
  const type = node.type as string | { displayName?: string; name?: string }
  return typeof type === "string"
    ? type
    : (type?.displayName ?? type?.name ?? "icon")
}

/** Springs the slot to the natural width of its content when the label changes; other resizes (a late web font) jump. */
function useMorphWidth(
  content: RefObject<HTMLElement | null>,
  key: string,
  reduced: boolean
) {
  const width = useMotionValue<number | "auto">("auto")
  const lastKey = useRef(key),
    armedUntil = useRef(0)
  useLayoutEffect(() => {
    if (lastKey.current === key) return
    lastKey.current = key
    armedUntil.current = performance.now() + 700
  }, [key])
  useEffect(() => {
    const node = content.current,
      slot = node?.parentElement
    if (!node || !slot || typeof ResizeObserver === "undefined") return
    let measured = false
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.contentRect.width
      if (
        !next ||
        !measured ||
        reduced ||
        performance.now() > armedUntil.current
      ) {
        measured = next > 0
        width.jump(next || "auto")
        delete slot.dataset.morphing
        return
      }
      slot.dataset.morphing = ""
      animate(width, next, {
        ...motionTokens.spring.morph,
        onComplete: () => {
          delete slot.dataset.morphing
        },
      })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [content, reduced, width])
  return width
}

type Glyph = { id: string; char: string; order: number }
const toGlyphs = (chars: string[], seq: number): Glyph[] =>
  chars.map((char, order) => ({ id: `${seq}:${order}`, char, order }))

/** Shared leading and trailing characters keep their identity, so "Copy page" to "Copied" only replaces the changed letters. */
function useGlyphs(text: string) {
  const [state, setState] = useState(() => ({
    text,
    seq: 0,
    glyphs: toGlyphs([...text], 0),
  }))
  if (state.text === text) return state.glyphs
  const prev = [...state.text],
    next = [...text]
  let start = 0,
    end = 0
  while (
    start < prev.length &&
    start < next.length &&
    prev[start] === next[start]
  )
    start++
  while (
    end < prev.length - start &&
    end < next.length - start &&
    prev[prev.length - 1 - end] === next[next.length - 1 - end]
  )
    end++
  if (start < 2) start = 0
  if (end < 2) end = 0
  const seq = state.seq + 1
  const glyphs = [
    ...state.glyphs.slice(0, start),
    ...toGlyphs(next.slice(start, next.length - end), seq),
    ...state.glyphs.slice(state.glyphs.length - end),
  ]
  setState({ text, seq, glyphs })
  return glyphs
}

function MorphText({ text, reduced }: { text: string; reduced: boolean }) {
  const glyphs = useGlyphs(text)
  return (
    <span className={styles.glyphs}>
      <AnimatePresence mode="popLayout" initial={false}>
        {glyphs.map((glyph) => (
          <motion.span
            key={glyph.id}
            className={styles.glyph}
            layout={reduced ? false : "position"}
            layoutDependency={text}
            initial={reduced ? fadeIn : glyphIn}
            animate={rest}
            exit={reduced ? fadeOut : glyphOut}
            transition={
              reduced
                ? { duration: motionTokens.duration.instant }
                : {
                    duration: motionTokens.duration.standard,
                    ease: [...motionTokens.ease.enter],
                    delay: Math.min(
                      glyph.order * motionTokens.stagger.char,
                      0.1
                    ),
                    layout: motionTokens.spring.morph,
                  }
            }
          >
            {glyph.char}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  )
}

/** The main action morphs its icon and label in place while its width follows on a spring; the menu half never scales, so the menu opens from a still anchor. */
export function SplitButton({
  label,
  actions,
  onClick,
  disabled,
  icon,
  variant = "primary",
  className,
}: SplitButtonProps) {
  const reduced = useReducedMotion() ?? false
  const contentRef = useRef<HTMLSpanElement>(null)
  const glyph = iconKey(icon)
  const width = useMorphWidth(contentRef, `${glyph}|${label}`, reduced)
  return (
    <DropdownMenu>
      <div data-variant={variant} className={cn(styles.group, className)}>
        <button
          data-primary=""
          className={styles.primary}
          type="button"
          onClick={onClick}
          disabled={disabled}
        >
          <motion.span
            className={styles.primarySlot}
            style={{ width }}
            aria-hidden="true"
          >
            <span ref={contentRef} className={styles.primaryContent}>
              {icon ? (
                <span className={styles.mainIcon}>
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={glyph}
                      className={styles.iconPhase}
                      initial={reduced ? fadeIn : iconIn}
                      animate={rest}
                      exit={reduced ? fadeOut : iconOut}
                      transition={
                        reduced
                          ? { duration: motionTokens.duration.instant }
                          : iconEnter
                      }
                    >
                      {icon}
                    </motion.span>
                  </AnimatePresence>
                </span>
              ) : null}
              <MorphText text={label} reduced={reduced} />
            </span>
          </motion.span>
          <span className={styles.srOnly} aria-live="polite">
            {label}
          </span>
        </button>
        <DropdownMenuTrigger
          className={styles.trigger}
          type="button"
          aria-label={`${label} more actions`}
          disabled={disabled}
        >
          <ChevronDown
            className={styles.chevron}
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </DropdownMenuTrigger>
      </div>
      <DropdownMenuContent sideOffset={4} align="end">
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.label}
            variant={action.destructive ? "destructive" : "default"}
            disabled={action.disabled}
            onSelect={action.onSelect}
          >
            {action.icon}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
