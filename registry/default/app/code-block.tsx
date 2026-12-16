"use client"

// Adapted from Arc UI (MIT License, https://uiarc.dev/components/code-block) — normalized for @composents

import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { ChevronDown, FileCode2 } from "lucide-react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react"
import { CopyButton } from "@/components/motion/copy-button"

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
  block:
    "w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground",
  header:
    "flex min-h-[52px] items-center justify-between gap-3 border-b border-border bg-muted/40 py-2 pr-3 pl-4 max-[420px]:pl-3",
  file: "flex min-w-0 items-baseline gap-2 text-sm leading-relaxed font-medium text-muted-foreground [&>svg]:shrink-0 [&>svg]:self-center",
  filename: "relative min-w-0 overflow-hidden text-foreground",
  swap: "inline-grid min-w-0 whitespace-nowrap [&>span]:min-w-0 [&>span]:[grid-area:1/1]",
  swapStack: "grid min-w-0 [&>span]:min-w-0 [&>span]:[grid-area:1/1]",
  swapText: "block overflow-hidden text-ellipsis",
  reserve: "invisible",
  sizer:
    "pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap",
  srOnly: "sr-only",
  language:
    "shrink-0 font-mono text-xs font-normal text-muted-foreground before:mr-2 before:opacity-50 before:content-['·']",
  viewport:
    "overflow-hidden [--code-collapsed:calc(var(--code-lines,0)*0.875rem*1.7+2.5rem)] max-[420px]:[--code-collapsed:calc(var(--code-lines,0)*0.75rem*1.7+2rem)]",
  pre: "relative m-0 overflow-auto p-5 font-mono text-sm leading-[1.7] whitespace-pre text-foreground outline-none [font-variant-ligatures:none] [tab-size:2] focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset max-[420px]:p-4 max-[420px]:text-xs max-[420px]:leading-[1.7]",
  code: "block",
  expand:
    "group/expand flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 border-t border-border bg-muted/40 px-4 text-sm font-medium text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset motion-reduce:transition-none",
  chevron: "grid shrink-0 place-items-center",
  comment: "text-muted-foreground italic",
  string: "text-emerald-700 dark:text-emerald-400",
  number: "text-amber-700 dark:text-amber-300",
  keyword: "text-violet-700 dark:text-violet-400",
  type: "text-sky-700 dark:text-sky-400",
  function: "text-rose-700 dark:text-rose-300",
  property: "text-yellow-800 dark:text-yellow-200",
  tag: "text-sky-700 dark:text-sky-400",
  punctuation: "text-muted-foreground",
} as const

export interface CodeBlockProps {
  /** Source shown in the block and copied by the action. */
  code: string
  /** File name displayed in the header. */
  filename?: string
  /** Used for the header label and lightweight syntax highlighting. */
  language?: string
  /** Collapse longer sources to this many lines, with a toggle that expands the rest in place. */
  maxLines?: number
  className?: string
}

type TokenKind =
  | "comment"
  | "string"
  | "number"
  | "keyword"
  | "type"
  | "function"
  | "property"
  | "tag"
  | "punctuation"

const keywordPattern =
  /^(?:abstract|as|async|await|break|case|catch|class|const|continue|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|let|new|of|private|protected|public|readonly|return|set|static|switch|throw|try|type|typeof|var|void|while|with|yield|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE)$/
const literalPattern = /^(?:true|false|null|undefined|NaN|Infinity)$/
const typePattern =
  /^(?:Array|Boolean|Date|Error|Map|Number|Promise|Record|Set|String|ReactNode|HTMLElement|HTMLButtonElement|Event|unknown|never|void|any|boolean|number|string|object)$/
const tokenPattern =
  /\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$-]*\b|[{}[\]();,.<>:=+*/!?|&-]/g

function normaliseLanguage(language: string) {
  return language.toLowerCase().replace(/^\./, "")
}

function tokenKind(
  value: string,
  source: string,
  index: number,
  language: string
): TokenKind | undefined {
  if (
    value.startsWith("//") ||
    value.startsWith("/*") ||
    value.startsWith("<!--")
  )
    return "comment"
  if (value.startsWith('"') || value.startsWith("'") || value.startsWith("`")) {
    return language === "json" &&
      /^\s*:/.test(source.slice(index + value.length))
      ? "property"
      : "string"
  }
  if (/^\d/.test(value)) return "number"
  if (keywordPattern.test(value) || literalPattern.test(value)) return "keyword"
  if (typePattern.test(value)) return "type"
  if (/^[{}[\]();,.<>:=+*/!?|&-]$/.test(value)) return "punctuation"

  const before = source.slice(0, index)
  const after = source.slice(index + value.length)
  if (
    (language === "tsx" ||
      language === "jsx" ||
      language === "html" ||
      language === "vue") &&
    /<\/?$/.test(before)
  )
    return "tag"
  if (/^\s*\(/.test(after) && language !== "json") return "function"
  if (
    (language === "css" || language === "tsx" || language === "jsx") &&
    /^\s*[:=]/.test(after)
  )
    return "property"
  return undefined
}

function highlight(code: string, language: string): ReactNode[] {
  const parts: ReactNode[] = []
  let cursor = 0

  for (const match of code.matchAll(tokenPattern)) {
    const value = match[0]
    const index = match.index ?? 0
    if (cursor < index) parts.push(code.slice(cursor, index))

    const kind = tokenKind(value, code, index, language)
    parts.push(
      kind ? (
        <span className={styles[kind]} key={`${index}-${value}`}>
          {value}
        </span>
      ) : (
        <Fragment key={`${index}-${value}`}>{value}</Fragment>
      )
    )
    cursor = index + value.length
  }

  if (cursor < code.length) parts.push(code.slice(cursor))
  return parts
}

const textEnter = {
  duration: motionTokens.duration.standard,
  ease: [...motionTokens.ease.enter],
} as const
const textExit = {
  duration: motionTokens.duration.instant,
  ease: [...motionTokens.ease.standard],
} as const

/** Text that changes in place: the new words rise in with a soft blur while the old ones leave upward, faster. */
function SwapText({ value, reduced }: { value: string; reduced: boolean }) {
  return (
    <AnimatePresence initial={false}>
      <motion.span
        key={value}
        className={styles.swapText}
        initial={
          reduced
            ? false
            : {
                opacity: 0,
                y: "0.3em",
                filter: `blur(${motionTokens.blur.soft}px)`,
              }
        }
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        exit={
          reduced
            ? { opacity: 0, transition: { duration: 0 } }
            : {
                opacity: 0,
                y: "-0.3em",
                filter: `blur(${motionTokens.blur.subtle}px)`,
                transition: textExit,
              }
        }
        transition={reduced ? { duration: 0 } : textEnter}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  )
}

/** A new file name swaps in while its box follows the new width on a spring, then returns to auto so it can still truncate. */
function FileName({ name, reduced }: { name: string; reduced: boolean }) {
  const sizer = useRef<HTMLSpanElement>(null)
  const rest = useRef(0)
  const width = useMotionValue<number | "auto">("auto")
  useEffect(() => {
    const node = sizer.current
    if (!node) return
    const observer = new ResizeObserver(() => {
      rest.current = node.offsetWidth
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const moving = width.get(),
      to = sizer.current?.offsetWidth ?? 0
    const from = typeof moving === "number" ? moving : rest.current
    rest.current = to
    if (reduced || !from || !to || Math.abs(from - to) < 1) {
      width.jump("auto")
      return
    }
    width.jump(from)
    const controls = animate(width, to, {
      ...motionTokens.spring.morph,
      onComplete: () => width.jump("auto"),
    })
    return () => controls.stop()
  }, [name, reduced, width])
  return (
    <motion.span className={cn(styles.swap, styles.filename)} style={{ width }}>
      <span ref={sizer} className={styles.sizer} aria-hidden="true">
        {name}
      </span>
      <span className={styles.swapStack} aria-hidden="true">
        <SwapText value={name} reduced={reduced} />
      </span>
      <span className={styles.srOnly}>{name}</span>
    </motion.span>
  )
}

export function CodeBlock({
  code,
  filename,
  language = "tsx",
  maxLines,
  className,
}: CodeBlockProps) {
  const displayLanguage = normaliseLanguage(language)
  const reduced = useReducedMotion() ?? false
  const preId = useId()
  const lineCount = code.split("\n").length
  const collapsible = maxLines != null && maxLines > 0 && lineCount > maxLines
  const [expanded, setExpanded] = useState(false)
  const open = !collapsible || expanded
  const preRef = useRef<HTMLPreElement>(null)
  const measured = useRef<{ full: number; collapsed: number } | null>(null)
  // Before the first measurement the clip height comes from CSS, so the server render is already collapsed.
  const height = useMotionValue<number | string>(
    open ? "auto" : "var(--code-collapsed)"
  )
  const target = useRef({ open, reduced })
  const settleRef = useRef<(instant: boolean) => void>(() => {})

  // The source area follows its content on a spring: expanding, collapsing, and new code all resize smoothly.
  useLayoutEffect(() => {
    const pre = preRef.current
    if (!pre) return
    const settle = (instant: boolean) => {
      const sizes = measured.current
      if (!sizes) return
      const next = target.current.open ? sizes.full : sizes.collapsed
      if (instant || target.current.reduced || typeof height.get() !== "number")
        height.jump(next)
      else animate(height, next, motionTokens.spring.smooth)
    }
    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(pre)
      const full = pre.offsetHeight
      const collapsed = maxLines
        ? Math.min(
            full,
            Math.round(
              maxLines * parseFloat(style.lineHeight) +
                parseFloat(style.paddingTop) +
                parseFloat(style.paddingBottom)
            )
          )
        : full
      const first = !measured.current
      measured.current = { full, collapsed }
      settle(first)
    })
    observer.observe(pre)
    settleRef.current = settle
    return () => observer.disconnect()
  }, [height, maxLines])
  useLayoutEffect(() => {
    target.current = { open, reduced }
    settleRef.current(false)
  }, [open, reduced])
  const expandLabels = [
    `Show all ${lineCount} lines`,
    "Show fewer lines",
  ] as const

  return (
    <section
      className={cn(styles.block, className)}
      aria-label={
        filename ? `${filename} source code` : `${displayLanguage} source code`
      }
      style={
        maxLines ? ({ "--code-lines": maxLines } as CSSProperties) : undefined
      }
    >
      <header className={styles.header}>
        <div className={styles.file}>
          <FileCode2 size={16} strokeWidth={1.75} aria-hidden="true" />
          <FileName name={filename ?? "Source code"} reduced={reduced} />
          <span className={styles.language}>{displayLanguage}</span>
        </div>
        <CopyButton value={code} copyLabel="Copy code" className="shrink-0" />
      </header>
      <motion.div className={styles.viewport} style={{ height }}>
        <pre
          ref={preRef}
          id={preId}
          className={styles.pre}
          tabIndex={0}
          aria-label="Selectable source code"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.code
              key={code}
              className={styles.code}
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, transition: textExit }
              }
              transition={reduced ? { duration: 0 } : textEnter}
            >
              {highlight(code, displayLanguage)}
            </motion.code>
          </AnimatePresence>
        </pre>
      </motion.div>
      {collapsible && (
        <button
          type="button"
          className={styles.expand}
          aria-expanded={expanded}
          aria-controls={preId}
          onClick={() => setExpanded((value) => !value)}
        >
          {/* Both labels reserve the cell, so the chevron never moves when the words change. */}
          <span className={styles.swap} aria-hidden="true">
            {expandLabels.map((text) => (
              <span key={text} className={styles.reserve}>
                {text}
              </span>
            ))}
            <span className={styles.swapStack}>
              <SwapText
                value={expandLabels[expanded ? 1 : 0]}
                reduced={reduced}
              />
            </span>
          </span>
          <span className={styles.srOnly}>
            {expandLabels[expanded ? 1 : 0]}
          </span>
          <motion.span
            className={styles.chevron}
            aria-hidden="true"
            initial={false}
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
          >
            <ChevronDown size={16} strokeWidth={1.75} />
          </motion.span>
        </button>
      )}
    </section>
  )
}
