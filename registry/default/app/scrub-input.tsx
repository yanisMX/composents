"use client"

// Inspired by / adapted from Arc UI (MIT) — normalized for @composents

import * as React from "react"
import { createPortal } from "react-dom"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Transition,
} from "motion/react"

import { cn } from "@/lib/utils"

export type ScrubInputSource = "scrub" | "type" | "key" | "reset"

export interface ScrubInputChangeDetails {
  /** What produced the value: a label drag, a typed entry, an arrow key, or a double click reset. */
  source: ScrubInputSource
  /** The unit in effect after the change. */
  unit: string
}

/**
 * A compact number field for inspectors and property panels. Drag the label sideways to scrub the value
 * (with optional pointer lock so long drags never run out of screen), or click in and type an exact value
 * or arithmetic expression such as `12*2` or `(100-24)/2`. Hold Shift for coarse steps (10x) or Alt for
 * fine steps (0.1x). At `min` and `max` the shell stretches with rubber-band resistance and springs back.
 */
export interface ScrubInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    | "value"
    | "defaultValue"
    | "onChange"
    | "type"
    | "size"
    | "min"
    | "max"
    | "step"
    | "prefix"
  > {
  /** Text or a 16px icon. Icon labels need `aria-label` so the field keeps an accessible name. */
  label?: React.ReactNode
  value?: number
  defaultValue?: number
  /** Fires for every change, including each step of a scrub. */
  onValueChange?: (value: number, details: ScrubInputChangeDetails) => void
  /** Fires once when a change settles: a scrub ends, Enter or blur commits typing, or a key step lands. */
  onValueCommit?: (value: number, details: ScrubInputChangeDetails) => void
  min?: number
  max?: number
  /** One step for arrows and scrubbing. Defaults to 1. */
  step?: number
  /** Step with Alt held. Defaults to a tenth of `step`. */
  fineStep?: number
  /** Step with Shift held. Defaults to ten times `step`. */
  coarseStep?: number
  /** Decimal places kept. Defaults to the precision of `fineStep`. */
  precision?: number
  /** Pointer travel in px for one step while scrubbing. Defaults to 2. */
  pixelsPerStep?: number
  /** Values wrap around from `max` to `min` instead of stopping, as rotation does. Needs both limits. */
  wrap?: boolean
  /** The unit shown after the number. With more than one entry in `units`, it becomes a button that cycles them. */
  unit?: string
  defaultUnit?: string
  /** Units a typed value may carry, such as ["px", "%"]. Defaults to the current unit. */
  units?: readonly string[]
  onUnitChange?: (unit: string) => void
  /** Double click the label to return here. */
  resetValue?: number
  /** Shows how far the value sits between `min` and `max` as a quiet fill. On by default when both limits are set. */
  track?: boolean
  size?: "sm" | "md"
  /** Locks the pointer while scrubbing when the browser allows it. On by default. */
  pointerLock?: boolean
  className?: string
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
const DURATION_INSTANT = 0.1
const EASE_STANDARD = [0.2, 0, 0, 1] as const

const SLOP = 3
const STRAIN = 12
const OVERSHOOT_CAP = 90

function physicalSpring(visualDuration: number, bounce: number): Transition {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return {
    type: "spring",
    stiffness: root * root,
    damping: 2 * (1 - bounce) * root,
    mass: 1,
    restDelta: 0.01,
    restSpeed: 0.5,
  }
}

const SETTLE_SPRING = physicalSpring(SPRING_SMOOTH.visualDuration, 0)
const SHAKE_SPRING = physicalSpring(SPRING_SMOOTH.visualDuration, 0)

function decimalsOf(value: number) {
  const text = String(value)
  if (text.includes("e-")) return Number(text.split("e-")[1])
  return (text.split(".")[1] ?? "").length
}

function roundTo(value: number, places: number) {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

function rubber(distance: number, limit = STRAIN) {
  return (
    Math.sign(distance) *
    (1 - 1 / ((Math.abs(distance) * 0.55) / limit + 1)) *
    limit
  )
}

function formatNumber(value: number, places: number) {
  return String(roundTo(value, places)).replace(/^-0$/, "0")
}

type ParsedExpression = { value: number; unit?: string } | null

/** Evaluates `+ - * /` and parentheses over numbers that may carry a unit. Returns null for anything else or an unknown unit. */
export function evaluateScrubExpression(
  text: string,
  units: readonly string[]
): ParsedExpression {
  const source = text
    .trim()
    .replace(/,/g, ".")
    .replace(/[×x](?=\s*[\d(.])/gi, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
  if (!source) return null
  const tokens = source.match(/\d*\.?\d+(?:e[+-]?\d+)?|[a-z%°]+|[-+*/()]|\S/gi)
  if (!tokens) return null
  let index = 0
  let unit: string | undefined
  let bad = false
  const known = units.map((entry) => entry.toLowerCase())
  const peek = () => tokens[index]

  function primary(): number {
    const token = tokens![index++]
    if (token === "(") {
      const inner = sum()
      if (tokens![index++] !== ")") bad = true
      return inner
    }
    if (token === "-") return -primary()
    if (token === "+") return primary()
    if (token === undefined || !/^\d*\.?\d+/.test(token)) {
      bad = true
      return 0
    }
    const number = Number(token)
    const next = peek()
    if (next && /^[a-z%°]+$/i.test(next)) {
      index++
      const word = next.toLowerCase()
      const alias = word === "°" ? "deg" : word === "deg" ? "°" : word
      const found = known.includes(word)
        ? known.indexOf(word)
        : known.indexOf(alias)
      if (found < 0) bad = true
      else unit = units[found]
    }
    return number
  }

  function product(): number {
    let left = primary()
    while (peek() === "*" || peek() === "/") {
      const op = tokens![index++]
      const right = primary()
      left = op === "*" ? left * right : left / right
    }
    return left
  }

  function sum(): number {
    let left = product()
    while (peek() === "+" || peek() === "-") {
      const op = tokens![index++]
      const right = product()
      left = op === "+" ? left + right : left - right
    }
    return left
  }

  const value = sum()
  if (bad || index !== tokens.length || !Number.isFinite(value)) return null
  return { value, unit }
}

const subscribe = () => () => {}

function useHydrated() {
  return React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}

type DragState = {
  id: number
  lastX: number
  travel: number
  raw: number
  start: number
  moved: boolean
  locked: boolean
  mouse: boolean
}

export const ScrubInput = React.forwardRef<HTMLInputElement, ScrubInputProps>(
  function ScrubInput(
    {
      label = "X",
      value,
      defaultValue = 0,
      onValueChange,
      onValueCommit,
      min = -Infinity,
      max = Infinity,
      step = 1,
      fineStep,
      coarseStep,
      precision,
      pixelsPerStep = 2,
      wrap = false,
      unit: unitProp,
      defaultUnit,
      units,
      onUnitChange,
      resetValue,
      track,
      size = "md",
      pointerLock = true,
      className,
      disabled,
      id: idProp,
      onFocus,
      onBlur,
      onKeyDown,
      "aria-label": ariaLabel,
      ...rest
    },
    forwarded
  ) {
    const uid = React.useId()
    const id = idProp ?? `scrub-${uid.replace(/[^a-zA-Z0-9-]/g, "")}`
    const hydrated = useHydrated()
    const prefersReduced = useReducedMotion()
    const reduced = !!prefersReduced && hydrated

    const inputRef = React.useRef<HTMLInputElement>(null)
    const shellRef = React.useRef<HTMLDivElement>(null)
    const handleRef = React.useRef<HTMLLabelElement>(null)
    React.useImperativeHandle(forwarded, () => inputRef.current!, [])

    const fine = fineStep ?? step / 10
    const coarse = coarseStep ?? step * 10
    const places = precision ?? Math.max(decimalsOf(step), decimalsOf(fine))
    const canWrap =
      wrap && Number.isFinite(min) && Number.isFinite(max) && max > min
    const showTrack =
      (track ?? true) &&
      Number.isFinite(min) &&
      Number.isFinite(max) &&
      max > min

    const [inner, setInner] = React.useState(defaultValue)
    const current = value ?? inner
    const [innerUnit, setInnerUnit] = React.useState(
      defaultUnit ?? unitProp ?? units?.[0] ?? ""
    )
    const unit = unitProp ?? innerUnit
    const unitList = units ?? (unit ? [unit] : [])
    const [draft, setDraft] = React.useState<string | null>(null)
    const [scrubbing, setScrubbing] = React.useState<null | {
      locked: boolean
      mouse: boolean
    }>(null)
    const [modifier, setModifier] = React.useState<"fine" | "coarse" | null>(
      null
    )
    const [invalid, setInvalid] = React.useState(false)

    const latest = React.useRef({ current, unit })
    React.useEffect(() => {
      latest.current = { current, unit }
    }, [current, unit])

    const drag = React.useRef<DragState | null>(null)
    const suppressClick = React.useRef(false)
    const invalidTimer = React.useRef(0)
    React.useEffect(() => () => window.clearTimeout(invalidTimer.current), [])

    const strain = useMotionValue(0)
    const shellWidth = useMotionValue(160)
    const shellScale = useTransform(
      () => 1 + Math.abs(strain.get()) / Math.max(1, shellWidth.get())
    )
    const shellOrigin = useTransform(strain, (s) => (s >= 0 ? 0 : 1))
    const lean = useTransform(strain, (s) => s * 0.5)
    const fraction = showTrack
      ? Math.min(1, Math.max(0, (current - min) / (max - min)))
      : 0
    const fill = useMotionValue(fraction)
    const cursorX = useMotionValue(0)
    const cursorY = useMotionValue(0)

    React.useEffect(() => {
      const node = shellRef.current
      if (!node || typeof ResizeObserver === "undefined") return
      const observer = new ResizeObserver(() =>
        shellWidth.set(node.offsetWidth)
      )
      observer.observe(node)
      return () => observer.disconnect()
    }, [shellWidth])

    React.useEffect(() => {
      if (reduced || drag.current?.moved) {
        fill.jump(fraction)
        return
      }
      const controls = animate(fill, fraction, SPRING_SMOOTH)
      return () => controls.stop()
    }, [fill, fraction, reduced])

    const emit = React.useCallback(
      (
        next: number,
        source: ScrubInputSource,
        commit: boolean,
        nextUnit = latest.current.unit
      ) => {
        const changed = next !== latest.current.current
        if (changed) {
          latest.current = { current: next, unit: nextUnit }
          if (value === undefined) setInner(next)
          onValueChange?.(next, { source, unit: nextUnit })
        }
        if (commit) onValueCommit?.(next, { source, unit: nextUnit })
      },
      [onValueChange, onValueCommit, value]
    )

    const constrain = (next: number) => {
      const rounded = roundTo(next, places)
      if (canWrap) {
        const span = max - min
        return roundTo(((((rounded - min) % span) + span) % span) + min, places)
      }
      return Math.min(max, Math.max(min, rounded))
    }

    function bump(direction: number, kind: Transition = SETTLE_SPRING) {
      if (reduced) return
      animate(strain, 0, { ...kind, velocity: direction * 260 } as Transition)
    }

    function flagInvalid() {
      setInvalid(true)
      window.clearTimeout(invalidTimer.current)
      invalidTimer.current = window.setTimeout(() => setInvalid(false), 900)
      bump(-1, SHAKE_SPRING)
    }

    function commitDraft(text: string | null = draft) {
      setDraft(null)
      if (text === null) return true
      if (text.trim() === formatNumber(current, places)) return true
      const parsed = evaluateScrubExpression(text, unitList)
      if (!parsed) {
        flagInvalid()
        return false
      }
      let nextUnit = latest.current.unit
      if (parsed.unit && parsed.unit !== nextUnit) {
        nextUnit = parsed.unit
        if (unitProp === undefined) setInnerUnit(nextUnit)
        onUnitChange?.(nextUnit)
      }
      const next = constrain(parsed.value)
      if (!canWrap && (parsed.value > max || parsed.value < min)) {
        bump(parsed.value > max ? 1 : -1)
      }
      emit(next, "type", true, nextUnit)
      return true
    }

    function stepBy(
      direction: 1 | -1,
      event: { shiftKey: boolean; altKey: boolean }
    ) {
      const amount = event.shiftKey ? coarse : event.altKey ? fine : step
      const base = latest.current.current
      if (
        !canWrap &&
        ((direction > 0 && base >= max) || (direction < 0 && base <= min))
      ) {
        bump(direction)
        return
      }
      const snapped = event.shiftKey
        ? (direction > 0
            ? Math.floor(base / amount + 1e-9) + 1
            : Math.ceil(base / amount - 1e-9) - 1) * amount
        : base + direction * amount
      emit(constrain(snapped), "key", true)
    }

    const endScrub = React.useCallback(
      (cancel: boolean) => {
        const state = drag.current
        drag.current = null
        if (!state) return
        document.documentElement.style.removeProperty("cursor")
        if (document.pointerLockElement === handleRef.current) {
          document.exitPointerLock?.()
        }
        setScrubbing(null)
        setModifier(null)
        if (!state.moved) return
        suppressClick.current = true
        if (cancel) emit(state.start, "scrub", true)
        else
          onValueCommit?.(latest.current.current, {
            source: "scrub",
            unit: latest.current.unit,
          })
        if (reduced) strain.jump(0)
        else animate(strain, 0, SETTLE_SPRING)
      },
      [emit, onValueCommit, reduced, strain]
    )

    React.useEffect(() => {
      if (!scrubbing) return
      const onKey = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault()
          endScrub(true)
          return
        }
        if (event.key === "Shift" || event.key === "Alt") {
          setModifier(event.shiftKey ? "coarse" : event.altKey ? "fine" : null)
        }
      }
      const onLock = () => {
        if (
          drag.current?.locked &&
          document.pointerLockElement !== handleRef.current
        ) {
          endScrub(false)
        }
      }
      window.addEventListener("keydown", onKey)
      window.addEventListener("keyup", onKey)
      document.addEventListener("pointerlockchange", onLock)
      return () => {
        window.removeEventListener("keydown", onKey)
        window.removeEventListener("keyup", onKey)
        document.removeEventListener("pointerlockchange", onLock)
      }
    }, [endScrub, scrubbing])

    React.useEffect(
      () => () => {
        document.documentElement.style.removeProperty("cursor")
      },
      []
    )

    function onHandleDown(event: React.PointerEvent<HTMLLabelElement>) {
      if (
        disabled ||
        drag.current ||
        (event.pointerType === "mouse" && event.button !== 0)
      ) {
        return
      }
      event.preventDefault()
      if (draft !== null) commitDraft()
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Ignore if pointer capture is unavailable.
      }
      drag.current = {
        id: event.pointerId,
        lastX: event.clientX,
        travel: 0,
        raw: latest.current.current,
        start: latest.current.current,
        moved: false,
        locked: false,
        mouse: event.pointerType === "mouse",
      }
      cursorX.jump(event.clientX)
      cursorY.jump(event.clientY)
    }

    function onHandleMove(event: React.PointerEvent<HTMLLabelElement>) {
      const state = drag.current
      if (!state || event.pointerId !== state.id) return
      const locked = document.pointerLockElement === handleRef.current
      const dx = locked ? event.movementX : event.clientX - state.lastX
      state.lastX = event.clientX
      state.travel += dx
      if (!state.moved) {
        if (Math.abs(state.travel) < SLOP) return
        state.moved = true
        inputRef.current?.blur()
        document.documentElement.style.cursor = "ew-resize"
        if (pointerLock && state.mouse && handleRef.current?.requestPointerLock) {
          try {
            const request = handleRef.current.requestPointerLock() as unknown
            if (request instanceof Promise) request.catch(() => {})
          } catch {
            // Pointer lock is optional.
          }
        }
        setScrubbing({ locked: false, mouse: state.mouse })
      }
      if (locked && !state.locked) {
        state.locked = true
        setScrubbing({ locked: true, mouse: true })
      }

      if (locked) {
        const width = window.innerWidth
        cursorX.jump((((cursorX.get() + dx) % width) + width) % width)
      } else {
        cursorX.jump(event.clientX)
        cursorY.jump(event.clientY)
      }

      const amount = event.shiftKey ? coarse : event.altKey ? fine : step
      const mode = event.shiftKey ? "coarse" : event.altKey ? "fine" : null
      if (mode !== modifier) setModifier(mode)
      state.raw += (dx / pixelsPerStep) * amount

      if (!canWrap) {
        const perPx = amount / pixelsPerStep
        const over =
          state.raw > max
            ? (state.raw - max) / perPx
            : state.raw < min
              ? (state.raw - min) / perPx
              : 0
        if (Math.abs(over) > OVERSHOOT_CAP) {
          state.raw =
            (over > 0 ? max : min) + Math.sign(over) * OVERSHOOT_CAP * perPx
        }
        strain.jump(
          reduced
            ? 0
            : rubber(Math.max(-OVERSHOOT_CAP, Math.min(OVERSHOOT_CAP, over)))
        )
      }
      const snapped = Math.round(state.raw / amount) * amount
      const next = constrain(snapped)
      if (next !== latest.current.current) emit(next, "scrub", false)
    }

    function onHandleUp(event: React.PointerEvent<HTMLLabelElement>) {
      const state = drag.current
      if (!state || event.pointerId !== state.id) return
      endScrub(false)
    }

    function onHandleClick(event: React.MouseEvent<HTMLLabelElement>) {
      if (suppressClick.current) {
        suppressClick.current = false
        event.preventDefault()
        return
      }
      if (disabled) return
      event.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
    }

    function onHandleDoubleClick() {
      if (disabled || resetValue === undefined) return
      emit(constrain(resetValue), "reset", true)
    }

    function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
      onKeyDown?.(event)
      if (event.defaultPrevented) return
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault()
        if (draft !== null && !commitDraft()) return
        stepBy(event.key === "ArrowUp" ? 1 : -1, event)
        requestAnimationFrame(() => inputRef.current?.select())
        return
      }
      if (event.key === "Enter") {
        event.preventDefault()
        commitDraft()
        requestAnimationFrame(() => inputRef.current?.select())
        return
      }
      if (event.key === "Escape" && draft !== null) {
        event.preventDefault()
        event.stopPropagation()
        setDraft(null)
        requestAnimationFrame(() => inputRef.current?.select())
      }
    }

    function onInputFocus(event: React.FocusEvent<HTMLInputElement>) {
      onFocus?.(event)
      event.currentTarget.select()
    }

    function onInputBlur(event: React.FocusEvent<HTMLInputElement>) {
      onBlur?.(event)
      commitDraft()
    }

    function cycleUnit() {
      if (unitList.length < 2) return
      const next = unitList[(unitList.indexOf(unit) + 1) % unitList.length]!
      if (unitProp === undefined) setInnerUnit(next)
      onUnitChange?.(next)
      latest.current = { ...latest.current, unit: next }
    }

    const text = draft ?? formatNumber(current, places)
    const valueText = `${formatNumber(current, places)}${
      unit
        ? ` ${
            unit === "%"
              ? "percent"
              : unit === "deg" || unit === "°"
                ? "degrees"
                : unit
          }`
        : ""
    }`
    const multiplier =
      modifier === "coarse"
        ? `×${formatNumber(coarse / step, 2)}`
        : modifier === "fine"
          ? `×${formatNumber(fine / step, 3)}`
          : null
    const labelIsText = typeof label === "string" || typeof label === "number"

    return (
      <div
        data-slot="scrub-input"
        data-size={size}
        data-disabled={disabled ? "" : undefined}
        data-scrubbing={scrubbing ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        className={cn(
          "group relative isolate grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-stretch text-foreground",
          size === "sm" ? "h-[30px] text-xs" : "h-9 text-sm",
          disabled && "opacity-50",
          className
        )}
      >
        <motion.div
          ref={shellRef}
          aria-hidden="true"
          style={{ scaleX: shellScale, originX: shellOrigin }}
          className={cn(
            "absolute inset-0 -z-10 overflow-hidden border border-transparent bg-muted will-change-transform transition-[background-color,border-color] duration-150",
            size === "sm" ? "rounded-[9px]" : "rounded-lg",
            !disabled && "group-hover:border-border",
            "group-focus-within:border-foreground/50 group-focus-within:bg-card group-focus-within:hover:border-foreground/50",
            scrubbing && "border-foreground/50",
            invalid && "border-destructive group-focus-within:border-destructive"
          )}
        >
          {showTrack && (
            <motion.span
              style={{ scaleX: fill }}
              className={cn(
                "pointer-events-none absolute inset-0 origin-left transition-colors duration-150",
                scrubbing ? "bg-foreground/10" : "bg-foreground/[0.06]"
              )}
            />
          )}
        </motion.div>

        <label
          ref={handleRef}
          htmlFor={id}
          data-text={labelIsText ? "" : undefined}
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          onClick={onHandleClick}
          onDoubleClick={onHandleDoubleClick}
          className={cn(
            "flex min-w-[30px] touch-pan-y select-none items-center justify-center pl-2.5 pr-1 text-muted-foreground transition-colors duration-150 [&_svg]:size-3.5 [&_svg]:shrink-0",
            labelIsText && "font-medium",
            disabled
              ? "cursor-not-allowed"
              : "cursor-ew-resize hover:text-foreground",
            scrubbing && "text-foreground"
          )}
        >
          {label}
        </label>

        <motion.div
          style={{ x: lean }}
          className="flex min-w-0 items-center gap-0.5 pr-2.5"
        >
          <input
            {...rest}
            ref={inputRef}
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            role="spinbutton"
            aria-label={ariaLabel}
            aria-valuenow={current}
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-valuetext={valueText}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            value={text}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={onInputFocus}
            onBlur={onInputBlur}
            onKeyDown={onInputKeyDown}
            className="h-full min-w-0 flex-1 truncate border-0 bg-transparent pl-1 text-inherit tabular-nums outline-none selection:bg-foreground/15 focus-visible:outline-none disabled:cursor-not-allowed"
          />

          {unit &&
            (unitList.length > 1 ? (
              <button
                type="button"
                disabled={disabled}
                onClick={cycleUnit}
                aria-label={`Unit: ${unit}. Change unit`}
                className="relative inline-flex h-[22px] min-w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent px-1 text-xs text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-foreground/[0.07] hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={unit}
                    initial={
                      reduced
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, filter: "blur(2px)" }
                    }
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={
                      reduced
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            y: -6,
                            filter: "blur(2px)",
                            transition: { duration: DURATION_INSTANT },
                          }
                    }
                    transition={
                      reduced
                        ? { duration: DURATION_INSTANT }
                        : SPRING_SNAPPY
                    }
                    className="block"
                  >
                    {unit}
                  </motion.span>
                </AnimatePresence>
              </button>
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex h-[22px] min-w-[18px] shrink-0 items-center justify-center px-1 text-xs text-muted-foreground"
              >
                {unit}
              </span>
            ))}
        </motion.div>

        <AnimatePresence>
          {multiplier && !scrubbing?.locked && (
            <motion.span
              key="tag"
              aria-hidden="true"
              initial={
                reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                transition: { duration: DURATION_INSTANT },
              }}
              transition={
                reduced ? { duration: DURATION_INSTANT } : SPRING_SNAPPY
              }
              className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1.5 z-10 rounded-full bg-foreground px-2 py-0.5 text-xs leading-4 tabular-nums text-background"
            >
              {multiplier}
            </motion.span>
          )}
        </AnimatePresence>

        {hydrated &&
          scrubbing?.locked &&
          createPortal(
            <motion.div
              style={{ x: cursorX, y: cursorY }}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: DURATION_INSTANT,
                ease: [...EASE_STANDARD],
              }}
              className="pointer-events-none fixed left-0 top-0 z-[2147483647] -ml-[13px] -mt-2 flex items-center gap-1"
            >
              <svg
                width="26"
                height="16"
                viewBox="0 0 26 16"
                className="block drop-shadow-sm"
              >
                <path
                  d="M1.5 8 L7.5 2.5 V6 H18.5 V2.5 L24.5 8 L18.5 13.5 V10 H7.5 V13.5 Z"
                  className="fill-foreground stroke-background"
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                />
              </svg>
              <AnimatePresence>
                {multiplier && (
                  <motion.span
                    key="multiplier"
                    initial={
                      reduced
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.9, y: -2 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      transition: { duration: DURATION_INSTANT },
                    }}
                    transition={
                      reduced ? { duration: DURATION_INSTANT } : SPRING_SNAPPY
                    }
                    className="rounded-full bg-foreground px-1.5 py-0.5 text-xs leading-4 tabular-nums text-background"
                  >
                    {multiplier}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>,
            document.body
          )}
      </div>
    )
  }
)

export default ScrubInput
