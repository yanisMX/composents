"use client"

import * as React from "react"
import {
  arc,
  LayoutGroup,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react"

import { cn } from "@/lib/utils"

const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const

const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

const SELECTION_HOP: Transition = {
  ...SPRING_LAYOUT,
  layout: { ...SPRING_LAYOUT, path: arc({ strength: -0.2 }) },
}

type ColorSelectorContextValue = {
  value: string
  select: (value: string) => void
  name: string
  disabled: boolean
  required: boolean
  form?: string
}

const ColorSelectorContext =
  React.createContext<ColorSelectorContextValue | null>(null)

export interface ColorSelectorProps
  extends Omit<
    React.ComponentPropsWithRef<"fieldset">,
    "onChange" | "defaultValue"
  > {
  /** The selected color value, for controlled use. */
  value?: string
  /** The initial value when uncontrolled. Default: "" */
  defaultValue?: string
  /** Called with the item value when the selection changes. */
  onValueChange?: (value: string) => void
  /** The radio group name used in form submission. Generated when omitted. */
  name?: string
  /** Requires a choice before the form submits. Default: false */
  required?: boolean
}

/** A single color choice group. Pair with ColorSelectorLabel or an aria-label. */
export function ColorSelector({
  value,
  defaultValue = "",
  onValueChange,
  name,
  disabled = false,
  required = false,
  form,
  className,
  children,
  ...props
}: ColorSelectorProps) {
  const id = React.useId()
  const [internal, setInternal] = React.useState(defaultValue)
  const current = value ?? internal

  return (
    <ColorSelectorContext.Provider
      value={{
        value: current,
        select: (next) => {
          if (next === current) return
          if (value === undefined) setInternal(next)
          onValueChange?.(next)
        },
        name: name ?? id,
        disabled,
        required,
        form,
      }}
    >
      <fieldset
        data-slot="color-selector"
        {...props}
        disabled={disabled}
        form={form}
        className={cn("min-w-0 border-0 p-0", className)}
      >
        <LayoutGroup id={id}>{children}</LayoutGroup>
      </fieldset>
    </ColorSelectorContext.Provider>
  )
}

export type ColorSelectorLabelProps = React.ComponentPropsWithRef<"legend">

export function ColorSelectorLabel({
  className,
  ...props
}: ColorSelectorLabelProps) {
  return (
    <legend
      {...props}
      className={cn(
        "mb-3 p-0 text-sm font-medium text-muted-foreground",
        className
      )}
    />
  )
}

export type ColorSelectorListProps = React.ComponentPropsWithRef<"div">

export function ColorSelectorList({
  className,
  ...props
}: ColorSelectorListProps) {
  return (
    <div
      {...props}
      className={cn("flex flex-wrap items-center gap-3 p-1", className)}
    />
  )
}

export interface ColorSelectorItemProps
  extends Omit<
    React.ComponentPropsWithRef<"input">,
    | "type"
    | "value"
    | "defaultValue"
    | "checked"
    | "defaultChecked"
    | "name"
    | "children"
    | "size"
  > {
  /** Value reported and submitted when this color is picked. */
  value: string
  /** Any CSS color, including a custom property. */
  color: string
  /** Accessible color name; selection never relies on color alone. */
  label: string
  /** Applied to the visible swatch surface. */
  className?: string
}

export function ColorSelectorItem({
  value,
  color,
  label,
  disabled = false,
  className,
  style,
  onChange,
  ...props
}: ColorSelectorItemProps) {
  const context = React.useContext(ColorSelectorContext)
  const reduce = useReducedMotion() ?? false
  if (!context) {
    throw new Error("ColorSelectorItem must be used within ColorSelector")
  }

  const selected = context.value === value
  const unavailable = disabled || context.disabled

  return (
    <motion.label
      tabIndex={-1}
      whileTap={reduce || unavailable ? undefined : { scale: 0.94 }}
      transition={SPRING_PRESS}
      className={cn(
        "relative inline-flex shrink-0 rounded-full",
        unavailable ? "cursor-not-allowed opacity-40" : "cursor-pointer"
      )}
    >
      <input
        {...props}
        type="radio"
        name={context.name}
        value={value}
        checked={selected}
        disabled={unavailable}
        required={context.required}
        form={context.form}
        aria-label={label}
        onChange={(event) => {
          onChange?.(event)
          if (!event.defaultPrevented) context.select(value)
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        style={style}
        className={cn(
          "relative flex size-11 items-center justify-center rounded-full border border-foreground/10 bg-muted/60",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring",
          className
        )}
      >
        {selected && (
          <motion.span
            layoutId={reduce ? undefined : "color-selection"}
            initial={false}
            transition={SELECTION_HOP}
            className="pointer-events-none absolute -inset-1 rounded-full border-2"
            style={{
              borderColor: `color-mix(in srgb, ${color} 65%, transparent)`,
            }}
          />
        )}
        <span
          className="size-5 rounded-full border border-foreground/10"
          style={{ backgroundColor: color }}
        />
      </span>
    </motion.label>
  )
}
