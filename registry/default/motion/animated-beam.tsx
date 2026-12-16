import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

export interface AnimatedBeamProps {
  className?: string
  containerRef: React.RefObject<HTMLElement | null>
  fromRef: React.RefObject<HTMLElement | null>
  toRef: React.RefObject<HTMLElement | null>
  curvature?: number
  reverse?: boolean
  duration?: number
  delay?: number
  pathColor?: string
  pathWidth?: number
  gradientStartColor?: string
  gradientStopColor?: string
}

export function AnimatedBeam({
  className,
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  duration = 3.2,
  delay = 0,
  pathColor = "currentColor",
  pathWidth = 2,
  gradientStartColor = "#6366f1",
  gradientStopColor = "#06b6d4",
}: AnimatedBeamProps) {
  const id = React.useId()
  const prefersReducedMotion = useReducedMotion()
  const [pathD, setPathD] = React.useState("")
  const [svgDimensions, setSvgDimensions] = React.useState({
    width: 0,
    height: 0,
  })

  React.useEffect(() => {
    const updatePath = () => {
      if (!containerRef.current || !fromRef.current || !toRef.current) return

      const containerRect = containerRef.current.getBoundingClientRect()
      const rectA = fromRef.current.getBoundingClientRect()
      const rectB = toRef.current.getBoundingClientRect()

      const width = containerRect.width
      const height = containerRect.height
      setSvgDimensions({ width, height })

      const startX = rectA.left - containerRect.left + rectA.width / 2
      const startY = rectA.top - containerRect.top + rectA.height / 2
      const endX = rectB.left - containerRect.left + rectB.width / 2
      const endY = rectB.top - containerRect.top + rectB.height / 2

      const controlX = (startX + endX) / 2
      const controlY = (startY + endY) / 2 - curvature

      setPathD(
        `M ${startX},${startY} Q ${controlX},${controlY} ${endX},${endY}`
      )
    }

    const observer = new ResizeObserver(updatePath)
    if (containerRef.current) {
      observer.observe(containerRef.current)
    }
    updatePath()

    return () => observer.disconnect()
  }, [containerRef, fromRef, toRef, curvature])

  const gradientAnimate = reverse
    ? {
        x1: ["90%", "-10%"],
        x2: ["100%", "0%"],
      }
    : {
        x1: ["10%", "110%"],
        x2: ["0%", "100%"],
      }

  return (
    <svg
      fill="none"
      width={svgDimensions.width}
      height={svgDimensions.height}
      viewBox={`0 0 ${svgDimensions.width} ${svgDimensions.height}`}
      className={cn(
        "pointer-events-none absolute inset-0 text-border",
        className
      )}
    >
      <path
        d={pathD}
        stroke={pathColor}
        strokeWidth={pathWidth}
        strokeOpacity={0.35}
        strokeLinecap="round"
      />
      <path
        d={pathD}
        stroke={`url(#${id})`}
        strokeWidth={pathWidth}
        strokeOpacity={1}
        strokeLinecap="round"
      />
      <defs>
        <motion.linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          initial={{ x1: "0%", x2: "0%", y1: "0%", y2: "0%" }}
          animate={prefersReducedMotion ? undefined : gradientAnimate}
          transition={{
            delay,
            duration,
            ease: [0.16, 1, 0.3, 1],
            repeat: Infinity,
            repeatDelay: 0.4,
          }}
        >
          <stop stopColor={gradientStartColor} stopOpacity="0" />
          <stop stopColor={gradientStartColor} />
          <stop offset="50%" stopColor={gradientStopColor} />
          <stop offset="100%" stopColor={gradientStopColor} stopOpacity="0" />
        </motion.linearGradient>
      </defs>
    </svg>
  )
}
