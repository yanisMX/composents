"use client"

// Adapted from Arc UI (MIT License, https://uiarc.dev/components/reactions) — normalized for @composents

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react"
import type {
  AnimationPlaybackControls,
  TargetAndTransition,
  Transition,
  Variants,
} from "motion/react"
import { Check, SmilePlus, X } from "lucide-react"
import type { LucideIcon } from "lucide-react"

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

const PILL =
  "group/pill relative inline-flex h-8 shrink-0 cursor-pointer touch-manipulation items-center rounded-full border border-border bg-card text-muted-foreground transition-colors duration-150 outline-none hover:z-[2] hover:bg-muted hover:text-foreground focus-visible:z-[2] focus-visible:ring-2 focus-visible:ring-ring/60 active:bg-muted motion-reduce:transition-none"
const CHOSEN = "aria-pressed:text-brand aria-pressed:[&_svg]:fill-current/20"

const styles = {
  root: "relative min-w-0",
  bar: "relative flex flex-wrap items-center gap-x-1.5 gap-y-2",
  pill: `${PILL} gap-1.5 pr-[11px] pl-[9px] text-sm leading-none font-medium tabular-nums aria-pressed:border-brand/45 aria-pressed:bg-brand/10 aria-pressed:hover:border-brand/65 aria-pressed:hover:bg-brand/15 ${CHOSEN}`,
  add: `${PILL} w-[38px] justify-center data-[state=open]:bg-muted data-[state=open]:text-foreground`,
  icon: "grid size-4 shrink-0 place-items-center",
  addIcon: "grid size-4 shrink-0 place-items-center",
  addGlyph: "grid place-items-center [grid-area:1/1]",
  count: "inline-flex min-w-0",
  digits: "relative inline-flex w-max",
  digit: "inline-block",
  // The label appears after a short hover or on keyboard focus.
  tip: "pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-[1] -translate-x-1/2 translate-y-[3px] rounded-full border border-border bg-popover px-[9px] py-[5px] text-xs leading-tight font-normal whitespace-nowrap text-popover-foreground opacity-0 shadow-sm transition-[opacity,translate] duration-150 group-hover/pill:translate-y-0 group-hover/pill:opacity-100 group-hover/pill:delay-[450ms] group-focus-visible/pill:translate-y-0 group-focus-visible/pill:opacity-100 group-focus-visible/pill:delay-200 motion-reduce:transition-none",
  picker: "grid min-w-0 gap-0.5 p-[5px]",
  options: "relative isolate flex gap-0.5",
  highlight: "absolute top-0 left-0 -z-[1] size-10 rounded-full bg-muted",
  option: `relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-pressed:bg-brand/10 aria-pressed:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--brand)_45%,transparent)] motion-reduce:transition-none ${CHOSEN}`,
  optionIcon: "grid place-items-center",
  caption:
    "relative flex h-[22px] items-center justify-center text-xs leading-none text-muted-foreground",
  captionText: "inline-flex items-center gap-1 whitespace-nowrap",
  srOnly: "sr-only",
} as const

/**
 * A reaction bar for comments, posts, and release notes. Each pill shows one reaction and how many people chose it; the viewer's own reactions carry the accent.
 * Tapping a pill adds or removes the viewer's reaction, and the add button opens a compact picker that grows from it. Use it for quick acknowledgement;
 * when people need to say something specific, give them a reply field instead.
 */
export interface ReactionOption {
  id: string
  label: string
  icon: LucideIcon
}
export interface Reaction {
  id: string
  count: number
  reacted: boolean
}
export interface ReactionsProps {
  /** Every reaction the picker offers, in picker order. */
  options: ReactionOption[]
  /** Controlled reactions. Pills keep this order, and a reaction whose count reaches zero leaves the bar. */
  value?: Reaction[]
  defaultValue?: Reaction[]
  /** Called with the next reactions and the change that produced them. */
  onValueChange?: (
    next: Reaction[],
    change: { id: string; reacted: boolean }
  ) => void
  /** Accessible name for the bar. */
  label?: string
  className?: string
}

const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const standard = [...motionTokens.ease.standard] as [
  number,
  number,
  number,
  number,
]
const blur = (px: number) => `blur(${px}px)`
const noop = () => () => {}

/** Reduced motion only counts after hydration, so the server and the first client render always agree. */
function useReduced() {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
  const reduced = useReducedMotion() ?? false
  return hydrated && reduced
}

/** Follows the natural size of `content`: after `key` changes the size springs to it; any other resize (a late font, a reflow) jumps, so nothing wobbles on load. */
function useFollowSize(
  content: RefObject<HTMLElement | null>,
  axis: "width" | "height",
  key: string,
  reduced: boolean,
  transition: Transition
) {
  const size = useMotionValue<number | "auto">("auto")
  const lastKey = useRef(key),
    armedUntil = useRef(0)
  useLayoutEffect(() => {
    if (lastKey.current === key) return
    lastKey.current = key
    armedUntil.current = performance.now() + 700
  }, [key])
  useEffect(() => {
    const node = content.current
    if (!node || typeof ResizeObserver === "undefined") return
    let measured = false
    let sizing: AnimationPlaybackControls | undefined
    // Border-box sizes ignore transforms, so a pill that is still scaling in reports its real width.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const box = entry.borderBoxSize?.[0]
      const next = box
        ? axis === "width"
          ? box.inlineSize
          : box.blockSize
        : axis === "width"
          ? node.offsetWidth
          : node.offsetHeight
      sizing?.stop()
      if (!measured || reduced || performance.now() > armedUntil.current) {
        measured = true
        size.jump(next)
        return
      }
      sizing = animate(size, next, transition)
    })
    observer.observe(node, { box: "border-box" })
    return () => {
      observer.disconnect()
      sizing?.stop()
    }
  }, [axis, content, reduced, size, transition])
  return size
}

/** Digits roll in the direction the count moved: up and out when it grows, down when it shrinks. Only the digits that change move. */
const digitMotion: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${direction * 0.55}em`,
    filter: blur(motionTokens.blur.subtle),
  }),
  center: { opacity: 1, y: "0em", filter: blur(0) },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${direction * -0.55}em`,
    filter: blur(motionTokens.blur.subtle),
    transition: { duration: motionTokens.duration.fast, ease: standard },
  }),
}
const digitStill: Variants = {
  enter: { opacity: 1 },
  center: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0 } },
}
const digitTransition = {
  y: motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: enter },
  filter: { duration: motionTokens.duration.fast, ease: enter },
}

function RollingCount({ value, reduced }: { value: number; reduced: boolean }) {
  const [roll, setRoll] = useState({ value, direction: 1 })
  if (roll.value !== value)
    setRoll({ value, direction: value > roll.value ? 1 : -1 })
  const row = useRef<HTMLSpanElement>(null)
  const text = String(value)
  const width = useFollowSize(
    row,
    "width",
    text,
    reduced,
    motionTokens.spring.morph
  )
  return (
    <motion.span className={styles.count} style={{ width }} aria-hidden="true">
      <span ref={row} className={styles.digits}>
        <AnimatePresence
          mode="popLayout"
          initial={false}
          custom={roll.direction}
        >
          {[...text].map((digit, index) => (
            <motion.span
              key={`${text.length - index}:${digit}`}
              className={styles.digit}
              custom={roll.direction}
              variants={reduced ? digitStill : digitMotion}
              initial="enter"
              animate="center"
              exit="exit"
              transition={reduced ? { duration: 0 } : digitTransition}
            >
              {digit}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

/** An impulse rather than a keyframe: the icon starts at rest with velocity, overshoots, and settles. A quick second tap adds to the motion instead of restarting it. */
// motion: an impulse spring with velocity and a small overshoot is the point of the kick, so it keeps its own physics.
const kick = { type: "spring", stiffness: 420, damping: 39 } as const

function KickIcon({
  icon: Icon,
  pop,
  reduced,
}: {
  icon: LucideIcon
  pop: number
  reduced: boolean
}) {
  const scale = useMotionValue(1),
    rotate = useMotionValue(0)
  const seen = useRef(0)
  useEffect(() => {
    if (pop <= seen.current) return
    seen.current = pop
    if (reduced) return
    animate(scale, 1, { ...kick, velocity: scale.getVelocity() + 11 })
    animate(rotate, 0, { ...kick, velocity: rotate.getVelocity() - 420 })
  }, [pop, reduced, rotate, scale])
  useEffect(
    () => () => {
      scale.stop()
      rotate.stop()
    },
    [rotate, scale]
  )
  return (
    <motion.span
      className={styles.icon}
      style={{ scale, rotate }}
      aria-hidden="true"
    >
      <Icon size={16} strokeWidth={1.75} />
    </motion.span>
  )
}

const rest: TargetAndTransition = {
  opacity: 1,
  scale: 1,
  y: 0,
  filter: blur(0),
}
const fadeIn: TargetAndTransition = { opacity: 0 }
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
}
const pillIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.5,
  filter: blur(motionTokens.blur.soft),
}
const pillOut: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: blur(motionTokens.blur.subtle),
  transition: { duration: motionTokens.duration.fast, ease: standard },
}
const pillTransition = {
  layout: motionTokens.spring.morph,
  scale: motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: enter },
  filter: { duration: motionTokens.duration.fast, ease: enter },
}
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: blur(motionTokens.blur.subtle),
}
const iconOut: TargetAndTransition = {
  ...iconIn,
  transition: { duration: motionTokens.duration.fast, ease: standard },
}
const iconEnter = {
  ...motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: enter },
  filter: { duration: motionTokens.duration.fast, ease: enter },
}
const textIn: TargetAndTransition = {
  opacity: 0,
  y: "0.3em",
  filter: blur(motionTokens.blur.soft),
}
const textOut: TargetAndTransition = {
  opacity: 0,
  y: "-0.3em",
  filter: blur(motionTokens.blur.subtle),
  transition: { duration: motionTokens.duration.fast, ease: standard },
}

/** The tray of every option. A shared highlight glides to the hovered or focused option, and a caption names it, so an icon never has to explain itself. */
function Picker({
  options,
  reacted,
  reduced,
  onPick,
}: {
  options: ReactionOption[]
  reacted: Set<string>
  reduced: boolean
  onPick: (id: string) => void
}) {
  const [focusIndex, setFocusIndex] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const active = Math.min(hovered ?? focusIndex, options.length - 1)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const x = useMotionValue(0)
  const placed = useRef(false)
  /** Arrow keys land the highlight instantly; only the pointer glides it. */
  const keyNav = useRef(false)
  useLayoutEffect(() => {
    const target = buttons.current[active]?.offsetLeft ?? 0
    if (!placed.current || reduced || keyNav.current) {
      placed.current = true
      x.jump(target)
      return
    }
    // A new target retargets the running spring and keeps its velocity, so a fast sweep glides instead of stepping.
    animate(x, target, motionTokens.spring.morph)
  }, [active, reduced, x])
  useEffect(() => () => x.stop(), [x])
  // The popover is positioned a frame after it mounts, so focus waits for it to be visible.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      buttons.current[0]?.focus({ preventScroll: true })
    )
    return () => cancelAnimationFrame(frame)
  }, [])

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    }
    const count = options.length
    const next =
      event.key in steps
        ? (focusIndex + steps[event.key]! + count) % count
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? count - 1
            : -1
    if (next < 0) return
    event.preventDefault()
    keyNav.current = true
    setHovered(null)
    setFocusIndex(next)
    buttons.current[next]?.focus()
  }

  const option = options[active]
  const chosen = option ? reacted.has(option.id) : false
  return (
    <>
      <div
        className={styles.options}
        role="toolbar"
        aria-label="Reactions"
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        onPointerLeave={() => setHovered(null)}
      >
        <motion.span
          className={styles.highlight}
          style={{ x }}
          aria-hidden="true"
        />
        {options.map((item, index) => {
          const Icon = item.icon
          const lit = index === active
          return (
            <motion.button
              key={item.id}
              ref={(node) => {
                buttons.current[index] = node
              }}
              type="button"
              className={styles.option}
              aria-label={item.label}
              aria-pressed={reacted.has(item.id)}
              tabIndex={index === focusIndex ? 0 : -1}
              onFocus={() => setFocusIndex(index)}
              onPointerMove={(event) => {
                keyNav.current = false
                if (event.pointerType === "mouse" && hovered !== index)
                  setHovered(index)
              }}
              onClick={() => onPick(item.id)}
              initial={reduced ? fadeIn : iconIn}
              animate={rest}
              transition={
                reduced
                  ? { duration: motionTokens.duration.fast }
                  : {
                      ...iconEnter,
                      delay: 0.04 + index * motionTokens.stagger.item,
                      opacity: {
                        ...iconEnter.opacity,
                        delay: 0.04 + index * motionTokens.stagger.item,
                      },
                      filter: {
                        ...iconEnter.filter,
                        delay: 0.04 + index * motionTokens.stagger.item,
                      },
                    }
              }
            >
              <motion.span
                className={styles.optionIcon}
                animate={{
                  scale: lit && !reduced ? 1.14 : 1,
                  y: lit && !reduced ? -1 : 0,
                }}
                transition={motionTokens.spring.snappy}
              >
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              </motion.span>
            </motion.button>
          )
        })}
      </div>
      <div className={styles.caption} aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {option && (
            <motion.span
              key={`${option.id}:${chosen}`}
              className={styles.captionText}
              initial={reduced ? fadeIn : textIn}
              animate={rest}
              exit={reduced ? fadeOut : textOut}
              transition={{
                duration: reduced
                  ? motionTokens.duration.fast
                  : motionTokens.duration.standard,
                ease: enter,
              }}
            >
              {chosen && <Check size={12} strokeWidth={2} />}
              {option.label}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

export function Reactions({
  options,
  value,
  defaultValue = [],
  onValueChange,
  label = "Reactions",
  className,
}: ReactionsProps) {
  const reduced = useReduced()
  const groupId = useId()
  const [own, setOwn] = useState(defaultValue)
  const list = value ?? own
  const [pops, setPops] = useState<Record<string, number>>({})
  const [announcement, setAnnouncement] = useState("")
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const refocus = useRef<string | null>(null)
  const byId = new Map(options.map((option) => [option.id, option]))
  const shown = list.filter(
    (reaction) => reaction.count > 0 && byId.has(reaction.id)
  )
  const reacted = new Set(
    shown.filter((reaction) => reaction.reacted).map((reaction) => reaction.id)
  )
  // Wrapping onto a new row changes the bar's height; the height follows on a spring instead of shoving the content below.
  const height = useFollowSize(
    bar,
    "height",
    shown.map((reaction) => `${reaction.id}${reaction.count}`).join(),
    reduced,
    motionTokens.spring.smooth
  )

  // A pill that leaves while focused hands focus to its neighbour, or to the add button, so keyboard users never fall back to the page.
  useLayoutEffect(() => {
    const target = refocus.current
    if (!target) return
    refocus.current = null
    const next =
      target === "add"
        ? trigger.current
        : bar.current?.querySelector<HTMLElement>(
            `[data-reaction="${CSS.escape(target)}"]`
          )
    next?.focus()
  })

  function toggle(id: string) {
    const option = byId.get(id)
    if (!option) return
    const current = shown.find((reaction) => reaction.id === id)
    const add = !current?.reacted
    const count = Math.max(0, (current?.count ?? 0) + (add ? 1 : -1))
    const next = current
      ? list
          .map((reaction) =>
            reaction.id === id ? { ...reaction, count, reacted: add } : reaction
          )
          .filter((reaction) => reaction.count > 0)
      : [
          ...list.filter((reaction) => reaction.id !== id),
          { id, count: 1, reacted: true },
        ]
    if (count === 0) {
      const pill = bar.current?.querySelector(
        `[data-reaction="${CSS.escape(id)}"]`
      )
      if (pill && pill === document.activeElement) {
        const index = shown.findIndex((reaction) => reaction.id === id)
        refocus.current = shown[index + 1]?.id ?? shown[index - 1]?.id ?? "add"
      }
    }
    if (add)
      setPops((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }))
    if (value === undefined) setOwn(next)
    setAnnouncement(
      add
        ? `Added ${option.label}. ${count} ${count === 1 ? "reaction" : "reactions"}.`
        : count
          ? `Removed ${option.label}. ${count} ${count === 1 ? "reaction" : "reactions"}.`
          : `Removed ${option.label}.`
    )
    onValueChange?.(next, { id, reacted: add })
  }

  function pick(id: string) {
    setOpen(false)
    trigger.current?.focus()
    toggle(id)
  }

  return (
    <motion.div className={cn(styles.root, className)} style={{ height }}>
      <div ref={bar} className={styles.bar} role="group" aria-label={label}>
        <LayoutGroup id={groupId}>
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((reaction) => {
              const option = byId.get(reaction.id)!
              const noun = reaction.count === 1 ? "reaction" : "reactions"
              return (
                <motion.button
                  key={reaction.id}
                  layout="position"
                  type="button"
                  className={styles.pill}
                  data-reaction={reaction.id}
                  aria-pressed={reaction.reacted}
                  aria-label={`${option.label}, ${reaction.count} ${noun}${reaction.reacted ? ", including yours" : ""}`}
                  onClick={() => toggle(reaction.id)}
                  initial={reduced ? fadeIn : pillIn}
                  animate={rest}
                  exit={reduced ? fadeOut : pillOut}
                  whileTap={{ scale: reduced ? 1 : 0.97 }}
                  transition={
                    reduced
                      ? {
                          duration: motionTokens.duration.fast,
                          layout: { duration: 0 },
                        }
                      : pillTransition
                  }
                >
                  <KickIcon
                    icon={option.icon}
                    pop={pops[reaction.id] ?? 0}
                    reduced={reduced}
                  />
                  <RollingCount value={reaction.count} reduced={reduced} />
                  <span className={styles.tip} aria-hidden="true">
                    {option.label}
                  </span>
                </motion.button>
              )
            })}
          </AnimatePresence>
          <Popover open={open} onOpenChange={setOpen}>
            {/* The add button anchors the picker, so it answers a press with colour and never scales. */}
            <PopoverTrigger asChild>
              <motion.button
                ref={trigger}
                layout="position"
                transition={
                  reduced
                    ? { layout: { duration: 0 } }
                    : { layout: motionTokens.spring.morph }
                }
                type="button"
                className={styles.add}
                aria-label="Add reaction"
              >
                <span className={styles.addIcon} aria-hidden="true">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={open ? "close" : "add"}
                      className={styles.addGlyph}
                      initial={reduced ? fadeIn : iconIn}
                      animate={rest}
                      exit={reduced ? fadeOut : iconOut}
                      transition={
                        reduced
                          ? { duration: motionTokens.duration.fast }
                          : iconEnter
                      }
                    >
                      {open ? (
                        <X size={16} strokeWidth={1.75} />
                      ) : (
                        <SmilePlus size={16} strokeWidth={1.75} />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </span>
                {!open && (
                  <span className={styles.tip} aria-hidden="true">
                    Add reaction
                  </span>
                )}
              </motion.button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              collisionPadding={12}
              aria-label="Add a reaction"
              className={styles.picker}
            >
              <Picker
                options={options}
                reacted={reacted}
                reduced={reduced}
                onPick={pick}
              />
            </PopoverContent>
          </Popover>
        </LayoutGroup>
      </div>
      <span className={styles.srOnly} role="status">
        {announcement}
      </span>
    </motion.div>
  )
}
