"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
  type Transition,
  type Variants,
} from "motion/react"

import { cn } from "@/lib/utils"

export interface PasswordRule {
  id: string
  label: string
  test: (password: string) => boolean
  /** Characters still missing. Shown as a rolling count beside the rule while it is unmet. */
  remaining?: (password: string) => number
}

export interface PasswordStrengthResult {
  level: 0 | 1 | 2 | 3 | 4
  label: string
  met: string[]
  /** True while the password is shorter than the short length, so the meter holds at its first step. */
  short?: boolean
}

/** The strength words, one per meter step. Override them to translate the meter. */
export interface PasswordStrengthLevels {
  tooShort: string
  weak: string
  fair: string
  good: string
  strong: string
}

/** Every user-facing string in PasswordStrength. All have English defaults; pass only the ones you change. */
export interface PasswordStrengthMessages {
  levels: PasswordStrengthLevels
  /** Name of the show password toggle (uses aria-pressed, so the name stays constant). */
  showPassword: string
  /** Accessible name of the strength meter. */
  meterLabel: string
  /** Meter value text while the field is empty. */
  noPassword: string
  /** Accessible name of the requirements list. */
  rulesLabel: string
  /** Read after a rule's label for screen readers, including leading punctuation. */
  ruleMet: string
  ruleNotMet: string
  /** Words around the rolling count beside an unmet rule, e.g. "4 more". */
  remainingPrefix: string
  remainingSuffix: string
  /** Polite live-region summary read after each change. */
  summary: (result: { label: string; met: number; total: number }) => string
}

export const defaultPasswordStrengthMessages: PasswordStrengthMessages = {
  levels: {
    tooShort: "Too short",
    weak: "Weak",
    fair: "Fair",
    good: "Good",
    strong: "Strong",
  },
  showPassword: "Show password",
  meterLabel: "Password strength",
  noPassword: "No password yet",
  rulesLabel: "Password requirements",
  ruleMet: ", met",
  ruleNotMet: ", not met",
  remainingPrefix: "",
  remainingSuffix: "more",
  summary: ({ label, met, total }) =>
    `Strength: ${label}. ${met} of ${total} requirements met.`,
}

/** Partial messages, with partial strength words, for the `messages` prop. */
export type PasswordStrengthMessagesInput = Partial<
  Omit<PasswordStrengthMessages, "levels">
> & { levels?: Partial<PasswordStrengthLevels> }

/**
 * New-password field with a 4-segment strength meter, animated checklist with drawn checkmarks,
 * rolling remaining-character odometer, morphing visibility toggle, and spring error shake.
 */
export interface PasswordStrengthProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "children"
  > {
  label?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string, strength: PasswordStrengthResult) => void
  /** Rules to check. Strength is the share of rules met, spread over four steps. */
  rules?: PasswordRule[]
  /** Error copy tied to the field. The field shakes once each time a new error appears. */
  error?: string
  revealed?: boolean
  onRevealedChange?: (revealed: boolean) => void
  /** Translated or reworded copy. */
  messages?: PasswordStrengthMessagesInput
  /** Below this many characters the meter holds at its first step and reads "Too short". Defaults to 8. */
  shortLength?: number
  /** How characters are counted for shortLength. Defaults to Unicode code points. */
  countCharacters?: (password: string) => number
}

/** Counts code points so an emoji or astral character counts as one. */
export const countCodePoints = (password: string) => Array.from(password).length

export interface PasswordRuleLabels {
  length: (minLength: number) => string
  case: string
  number: string
  symbol: string
}

export interface PasswordRuleOptions {
  /** Characters the length rule asks for. Defaults to 12. */
  minLength?: number
  /** Translated or reworded rule labels. */
  labels?: Partial<PasswordRuleLabels>
  /** How the length rule counts characters. Defaults to code points. */
  countCharacters?: (password: string) => number
}

const defaultRuleLabels: PasswordRuleLabels = {
  length: (minLength) => `At least ${minLength} characters`,
  case: "Upper and lowercase letters",
  number: "At least one number",
  symbol: "At least one symbol",
}

/** Built-in password rules (length, mixed case, number, symbol) with configurable minimum length and labels. */
export function createPasswordRules({
  minLength = 12,
  labels,
  countCharacters = countCodePoints,
}: PasswordRuleOptions = {}): PasswordRule[] {
  const copy = { ...defaultRuleLabels, ...labels }
  return [
    {
      id: "length",
      label: copy.length(minLength),
      test: (password) => countCharacters(password) >= minLength,
      remaining: (password) => Math.max(0, minLength - countCharacters(password)),
    },
    {
      id: "case",
      label: copy.case,
      test: (password) => /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password),
    },
    {
      id: "number",
      label: copy.number,
      test: (password) => /\p{N}/u.test(password),
    },
    {
      id: "symbol",
      label: copy.symbol,
      test: (password) => /[^\p{L}\p{N}\s]/u.test(password),
    },
  ]
}

export const defaultPasswordRules: PasswordRule[] = createPasswordRules()

export interface EstimateStrengthOptions {
  /** Below this many characters a password stays at the first step. Defaults to 8. */
  shortLength?: number
  /** Strength words for the result's label. */
  levels?: Partial<PasswordStrengthLevels>
  /** How characters are counted for shortLength. Defaults to code points. */
  countCharacters?: (password: string) => number
}

/** Scores a password locally: one step per share of rules met, capped at step 1 below `shortLength`. */
export function estimateStrength(
  password: string,
  rules: PasswordRule[] = defaultPasswordRules,
  {
    shortLength = 8,
    levels,
    countCharacters = countCodePoints,
  }: EstimateStrengthOptions = {}
): PasswordStrengthResult {
  if (!password) return { level: 0, label: "", met: [] }
  const words = { ...defaultPasswordStrengthMessages.levels, ...levels }
  const met = rules.filter((rule) => rule.test(password)).map((rule) => rule.id)
  if (countCharacters(password) < shortLength) {
    return { level: 1, label: words.tooShort, met, short: true }
  }
  const level = Math.min(
    4,
    Math.max(1, Math.round((met.length / Math.max(rules.length, 1)) * 4))
  ) as 1 | 2 | 3 | 4
  return {
    level,
    label:
      [words.weak, words.fair, words.good, words.strong][level - 1] ??
      words.weak,
    met,
  }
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
const BLUR_SUBTLE = 2
const BLUR_SOFT = 4
const ENTER_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]
const STANDARD_EASE: [number, number, number, number] = [0.2, 0, 0, 1]

const subscribe = () => () => {}
const useHydrated = () =>
  React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

const riseVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${BLUR_SOFT}px)`,
  }),
  center: {
    opacity: 1,
    y: "0em",
    filter: "blur(0px)",
    transition: { duration: DURATION_STANDARD, ease: ENTER_EASE },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${BLUR_SUBTLE}px)`,
    transition: { duration: DURATION_FAST, ease: STANDARD_EASE },
  }),
}

const fadeVariants: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: DURATION_FAST } },
  exit: { opacity: 0, transition: { duration: DURATION_INSTANT } },
}

const rollVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${0.45 * direction}em`,
    filter: `blur(${BLUR_SUBTLE}px)`,
  }),
  center: {
    opacity: 1,
    y: "0em",
    filter: "blur(0px)",
    transition: {
      y: SPRING_SNAPPY,
      opacity: { duration: DURATION_FAST },
      filter: { duration: DURATION_FAST },
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${-0.45 * direction}em`,
    filter: `blur(${BLUR_SUBTLE}px)`,
    transition: { duration: DURATION_FAST, ease: STANDARD_EASE },
  }),
}

function RollingNumber({
  value,
  reduced,
}: {
  value: number
  reduced: boolean
}) {
  const [track, setTrack] = React.useState({ value, direction: 1 })
  if (track.value !== value) {
    setTrack({ value, direction: value > track.value ? 1 : -1 })
  }
  const digits = String(value).split("")
  return (
    <span className="inline-flex tabular-nums">
      <AnimatePresence initial={false} custom={track.direction}>
        {digits.map((digit, index) => (
          <motion.span
            key={digits.length - 1 - index}
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { width: SPRING_MORPH, opacity: { duration: DURATION_FAST } }
            }
            className="relative inline-block overflow-x-clip"
          >
            <AnimatePresence
              mode="popLayout"
              initial={false}
              custom={track.direction}
            >
              <motion.span
                key={digit}
                custom={track.direction}
                variants={reduced ? fadeVariants : rollVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="inline-block"
              >
                {digit}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  )
}

function EyeMorph({
  slashed,
  reduced,
}: {
  slashed: boolean
  reduced: boolean
}) {
  const maskId = `eye-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const slash = { pathLength: slashed ? 1 : 0, opacity: slashed ? 1 : 0 }
  const transition: Transition = reduced
    ? { duration: 0 }
    : {
        pathLength: { duration: DURATION_STANDARD, ease: STANDARD_EASE },
        opacity: { duration: DURATION_INSTANT },
      }
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="24"
        height="24"
      >
        <rect width="24" height="24" fill="white" stroke="none" />
        <motion.path
          d="M3 3l18 18"
          stroke="black"
          strokeWidth={5}
          initial={false}
          animate={slash}
          transition={transition}
        />
      </mask>
      <g mask={`url(#${maskId})`}>
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </g>
      <motion.path
        d="M3 3l18 18"
        initial={false}
        animate={slash}
        transition={transition}
      />
    </svg>
  )
}

function RuleMark({
  met,
  delay,
  reduced,
}: {
  met: boolean
  delay: number
  reduced: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block size-4 shrink-0 rounded-full border-[1.25px] text-emerald-600 transition-colors duration-150 dark:text-emerald-400",
        met ? "border-transparent" : "border-foreground/25"
      )}
    >
      <motion.span
        initial={false}
        animate={{ scale: met ? 1 : 0.7, opacity: met ? 1 : 0 }}
        transition={
          reduced
            ? { duration: 0 }
            : {
                scale: { ...SPRING_SNAPPY, delay },
                opacity: {
                  duration: met ? DURATION_FAST : DURATION_INSTANT,
                  delay,
                },
              }
        }
        className="absolute -inset-[1.25px] rounded-[inherit] bg-emerald-500/15"
      />
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute -inset-[1.25px] size-4"
      >
        <motion.path
          d="M4.75 8.25 7 10.5l4.25-4.75"
          initial={false}
          animate={{ pathLength: met ? 1 : 0, opacity: met ? 1 : 0 }}
          transition={
            reduced
              ? { duration: 0 }
              : met
                ? {
                    pathLength: {
                      duration: DURATION_STANDARD,
                      ease: ENTER_EASE,
                      delay: delay + 0.06,
                    },
                    opacity: { duration: 0.05, delay: delay + 0.06 },
                  }
                : {
                    pathLength: {
                      duration: DURATION_FAST,
                      ease: STANDARD_EASE,
                    },
                    opacity: { duration: DURATION_FAST, delay: 0.06 },
                  }
          }
        />
      </svg>
    </span>
  )
}

function ErrorRow({
  id,
  text,
  reduced,
}: {
  id: string
  text: string
  reduced: boolean
}) {
  const copy = React.useRef<HTMLSpanElement>(null)
  const [height, setHeight] = React.useState<number | "auto">("auto")

  React.useEffect(() => {
    const node = copy.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setHeight(entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight)
      }
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.span
      initial={{ height: 0, opacity: 0 }}
      animate={{ height, opacity: 1 }}
      exit={{
        height: 0,
        opacity: 0,
        transition: reduced
          ? { duration: 0 }
          : { height: SPRING_SMOOTH, opacity: { duration: DURATION_INSTANT } },
      }}
      transition={
        reduced
          ? { duration: 0 }
          : { height: SPRING_SMOOTH, opacity: { duration: DURATION_FAST } }
      }
      className="block overflow-hidden"
    >
      <span
        ref={copy}
        id={id}
        className="relative block pt-2 text-xs leading-relaxed text-destructive"
      >
        <AnimatePresence mode="popLayout" initial={false} custom={1}>
          <motion.span
            key={text}
            custom={1}
            variants={reduced ? fadeVariants : riseVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="block"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

export const PasswordStrength = React.forwardRef<
  HTMLInputElement,
  PasswordStrengthProps
>(function PasswordStrength(
  {
    label = "Password",
    value: valueProp,
    defaultValue = "",
    onValueChange,
    onChange,
    rules = defaultPasswordRules,
    error,
    revealed: revealedProp,
    onRevealedChange,
    messages: messagesProp,
    shortLength,
    countCharacters,
    id,
    className,
    ...props
  },
  forwardedRef
) {
  const messages: PasswordStrengthMessages = {
    ...defaultPasswordStrengthMessages,
    ...messagesProp,
    levels: {
      ...defaultPasswordStrengthMessages.levels,
      ...messagesProp?.levels,
    },
  }
  const options: EstimateStrengthOptions = {
    shortLength,
    levels: messages.levels,
    countCharacters,
  }
  const generated = React.useId()
  const controlId = id ?? generated
  const rulesId = `${controlId}-rules`
  const errorId = `${controlId}-error`

  const hydrated = useHydrated()
  const prefersReduced = useReducedMotion()
  const reduced = hydrated && !!prefersReduced

  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const setInputRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node
      if (typeof forwardedRef === "function") forwardedRef(node)
      else if (forwardedRef) forwardedRef.current = node
    },
    [forwardedRef]
  )

  const [internal, setInternal] = React.useState(defaultValue)
  const value = valueProp ?? internal
  const [revealedInternal, setRevealedInternal] = React.useState(false)
  const revealed = revealedProp ?? revealedInternal
  const strength = estimateStrength(value, rules, options)
  const met = new Set(strength.met)

  const rank = strength.short ? 0.5 : strength.level
  const metKey = strength.met.join(" ")
  const [track, setTrack] = React.useState({
    rank,
    level: strength.level,
    previousLevel: strength.level,
    direction: 1,
    metKey,
    previousMet: metKey,
  })
  if (track.rank !== rank || track.metKey !== metKey) {
    setTrack({
      rank,
      level: strength.level,
      previousLevel:
        track.rank !== rank ? track.level : track.previousLevel,
      direction:
        track.rank === rank ? track.direction : rank > track.rank ? 1 : -1,
      metKey,
      previousMet: track.metKey !== metKey ? track.metKey : track.previousMet,
    })
  }
  const previousMet = new Set(track.previousMet.split(" ").filter(Boolean))
  const changed = rules
    .filter((rule) => met.has(rule.id) !== previousMet.has(rule.id))
    .map((rule) => rule.id)

  const lastRevealed = React.useRef(revealed)
  React.useEffect(() => {
    if (lastRevealed.current === revealed) return
    lastRevealed.current = revealed
    const node = inputRef.current
    if (!node || reduced) return
    const controls = animate(
      node,
      { opacity: [0.35, 1], filter: ["blur(2px)", "blur(0px)"] },
      { duration: DURATION_STANDARD, ease: ENTER_EASE }
    )
    return () => controls.stop()
  }, [revealed, reduced])

  const shake = useMotionValue(0)
  const shaking = React.useRef<AnimationPlaybackControls | null>(null)
  const lastError = React.useRef(error)
  React.useEffect(() => {
    const previous = lastError.current
    lastError.current = error
    if (!error || error === previous || reduced) return
    shaking.current?.stop()
    shaking.current = animate(shake, 0, {
      type: "spring",
      velocity: -240,
      stiffness: 900,
      damping: 57,
      restDelta: 0.1,
    })
  }, [error, reduced, shake])

  function toggleReveal() {
    if (revealedProp === undefined) setRevealedInternal(!revealed)
    onRevealedChange?.(!revealed)
  }

  const summary = strength.level
    ? messages.summary({
        label: strength.label,
        met: strength.met.length,
        total: rules.length,
      })
    : ""
  const describedBy = [
    props["aria-describedby"],
    error ? errorId : undefined,
    rulesId,
  ]
    .filter(Boolean)
    .join(" ")

  const isInvalid = Boolean(error || props["aria-invalid"])
  const toneClass =
    strength.level === 1
      ? "bg-destructive"
      : strength.level === 2
        ? "bg-amber-500"
        : strength.level >= 3
          ? "bg-emerald-500"
          : "bg-foreground/30"

  return (
    <div
      data-slot="password-strength"
      data-level={strength.level}
      className="grid min-w-0"
    >
      <label
        htmlFor={controlId}
        className="mb-2 text-sm font-medium text-foreground"
      >
        {label}
      </label>

      <motion.div
        style={{ x: shake }}
        className={cn(
          "flex min-h-11 items-center gap-1 rounded-xl border border-input bg-card pl-4 pr-[5px] transition-colors duration-150",
          "hover:not-focus-within:border-foreground/30 focus-within:border-foreground",
          isInvalid && "border-destructive focus-within:border-destructive"
        )}
      >
        <input
          autoComplete="new-password"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          {...props}
          ref={setInputRef}
          id={controlId}
          type={revealed ? "text" : "password"}
          value={value}
          onChange={(event) => {
            const next = event.target.value
            if (valueProp === undefined) setInternal(next)
            onChange?.(event)
            onValueChange?.(next, estimateStrength(next, rules, options))
          }}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={describedBy}
          className={cn(
            "h-[42px] w-full min-w-0 border-0 bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-muted-foreground pointer-coarse:text-base",
            className
          )}
        />
        <button
          type="button"
          onClick={toggleReveal}
          aria-label={messages.showPassword}
          aria-pressed={revealed}
          aria-controls={controlId}
          className={cn(
            "grid size-[34px] shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
            revealed ? "text-foreground" : "text-muted-foreground"
          )}
        >
          <EyeMorph slashed={revealed} reduced={reduced} />
        </button>
      </motion.div>

      <AnimatePresence initial={false}>
        {error ? (
          <ErrorRow key="error" id={errorId} text={error} reduced={reduced} />
        ) : null}
      </AnimatePresence>

      <div className="mt-3 flex items-center gap-3">
        <div
          role="meter"
          aria-label={messages.meterLabel}
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={strength.level}
          aria-valuetext={strength.level ? strength.label : messages.noPassword}
          className="grid min-w-0 flex-1 grid-cols-4 gap-[5px]"
        >
          {[0, 1, 2, 3].map((index) => {
            const on = index < strength.level
            const wave = on
              ? index - track.previousLevel
              : track.previousLevel - 1 - index
            return (
              <span
                key={index}
                className="relative isolate h-1 overflow-hidden rounded-full bg-border"
              >
                <motion.span
                  initial={false}
                  animate={{ x: on ? "0%" : "-101%" }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          ...SPRING_SMOOTH,
                          delay: Math.max(0, wave) * (on ? 0.05 : 0.03),
                        }
                  }
                  className={cn(
                    "absolute inset-0 rounded-[inherit] transition-colors duration-200",
                    toneClass
                  )}
                />
              </span>
            )
          })}
        </div>
        <span
          aria-hidden="true"
          className="relative block h-[1.4em] w-[4.5rem] shrink-0 whitespace-nowrap text-right text-sm font-medium text-foreground"
        >
          <AnimatePresence
            mode="popLayout"
            initial={false}
            custom={track.direction}
          >
            {strength.level ? (
              <motion.span
                key={strength.label}
                custom={track.direction}
                variants={reduced ? fadeVariants : riseVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="inline-block"
              >
                {strength.label}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </span>
      </div>

      <ul
        id={rulesId}
        aria-label={messages.rulesLabel}
        className="mt-4 grid list-none gap-1.5 p-0"
      >
        {rules.map((rule) => {
          const ok = met.has(rule.id)
          const remaining = value && !ok ? (rule.remaining?.(value) ?? 0) : 0
          const order = changed.indexOf(rule.id)
          return (
            <li
              key={rule.id}
              data-met={ok || undefined}
              className={cn(
                "flex min-h-5 items-center gap-2.5 text-sm transition-colors duration-200",
                ok ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <RuleMark
                met={ok}
                delay={order > 0 ? order * 0.05 : 0}
                reduced={reduced}
              />
              <span className="min-w-0">
                {rule.label}
                <span className="sr-only">
                  {ok ? messages.ruleMet : messages.ruleNotMet}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="relative ml-auto block whitespace-nowrap pl-2 text-xs text-muted-foreground"
              >
                <AnimatePresence mode="popLayout" initial={false} custom={1}>
                  {remaining > 0 ? (
                    <motion.span
                      key="remaining"
                      custom={1}
                      variants={reduced ? fadeVariants : riseVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="inline-flex items-baseline gap-[0.28em]"
                    >
                      {messages.remainingPrefix
                        ? `${messages.remainingPrefix} `
                        : null}
                      <RollingNumber value={remaining} reduced={reduced} />
                      {messages.remainingSuffix
                        ? ` ${messages.remainingSuffix}`
                        : null}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </span>
            </li>
          )
        })}
      </ul>

      <span className="sr-only" role="status">
        {summary}
      </span>
    </div>
  )
})

PasswordStrength.displayName = "PasswordStrength"

export default PasswordStrength
