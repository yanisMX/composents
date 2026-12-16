import * as React from "react"
import { useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

export interface MarqueeProps extends React.ComponentProps<"div"> {
  reverse?: boolean
  pauseOnHover?: boolean
  vertical?: boolean
  repeat?: number
  duration?: number
  fadeEdges?: boolean
}

export function Marquee({
  className,
  reverse = false,
  pauseOnHover = true,
  vertical = false,
  repeat = 4,
  duration = 28,
  fadeEdges = true,
  children,
  style,
  ...props
}: MarqueeProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      data-slot="marquee"
      style={
        {
          "--marquee-duration": `${duration}s`,
          "--marquee-gap": "1rem",
          ...style,
        } as React.CSSProperties
      }
      className={cn(
        "group relative flex overflow-hidden p-2 [gap:var(--marquee-gap)]",
        vertical ? "flex-col" : "flex-row",
        fadeEdges &&
          (vertical
            ? "[mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)]"
            : "[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"),
        className
      )}
      {...props}
    >
      {Array.from({ length: repeat }).map((_, index) => (
        <div
          key={index}
          aria-hidden={index > 0}
          className={cn(
            "flex shrink-0 justify-around [gap:var(--marquee-gap)]",
            vertical ? "flex-col" : "flex-row",
            !prefersReducedMotion &&
              (vertical
                ? "animate-[marquee-vertical_var(--marquee-duration)_linear_infinite]"
                : "animate-[marquee-horizontal_var(--marquee-duration)_linear_infinite]"),
            reverse && "[animation-direction:reverse]",
            pauseOnHover && "group-hover:[animation-play-state:paused]"
          )}
        >
          {children}
        </div>
      ))}
    </div>
  )
}
