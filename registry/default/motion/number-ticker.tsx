import * as React from "react"
import {
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react"

import { cn } from "@/lib/utils"

export interface NumberTickerProps extends React.ComponentProps<"span"> {
  value: number
  startValue?: number
  delay?: number
  decimalPlaces?: number
  prefix?: string
  suffix?: string
  locale?: string
}

export function NumberTicker({
  value,
  startValue = 0,
  delay = 0,
  decimalPlaces = 0,
  prefix = "",
  suffix = "",
  locale = "fr-FR",
  className,
  ...props
}: NumberTickerProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const isInView = useInView(ref, { once: true, margin: "-20px" })
  const motionValue = useMotionValue(prefersReducedMotion ? value : startValue)
  const springValue = useSpring(motionValue, {
    damping: 42,
    stiffness: 120,
  })

  const format = React.useCallback(
    (num: number) =>
      `${prefix}${Intl.NumberFormat(locale, {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      }).format(Number(num.toFixed(decimalPlaces)))}${suffix}`,
    [decimalPlaces, locale, prefix, suffix]
  )

  React.useEffect(() => {
    if (prefersReducedMotion) {
      if (ref.current) ref.current.textContent = format(value)
      return
    }
    if (!isInView) return
    const timer = window.setTimeout(() => {
      motionValue.set(value)
    }, delay * 1000)
    return () => window.clearTimeout(timer)
  }, [delay, format, isInView, motionValue, prefersReducedMotion, value])

  React.useEffect(() => {
    if (prefersReducedMotion) return
    return springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = format(latest)
      }
    })
  }, [format, prefersReducedMotion, springValue])

  return (
    <span
      ref={ref}
      data-slot="number-ticker"
      className={cn(
        "inline-block tabular-nums tracking-tight text-foreground",
        className
      )}
      {...props}
    >
      {format(prefersReducedMotion ? value : startValue)}
    </span>
  )
}
