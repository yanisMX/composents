"use client"

import * as React from "react"
import { Heart } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

const SPARKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2 - Math.PI / 2
  const far = index % 2 === 0
  const distance = far ? 15 : 11
  return {
    id: index,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: far ? "size-1" : "size-[3px]",
    delay: far ? 0.04 : 0.07,
  }
})

const BLOOM = { duration: 0.32, ease: EASE_OUT } as const
const DRAIN = { duration: 0.18, ease: EASE_OUT } as const
const SPARK = { duration: 0.42, ease: EASE_OUT } as const

type RollDirection = "up" | "down"

interface GlyphMotionContext {
  direction: RollDirection
  reduceMotion: boolean
}

const GLYPH_VARIANTS = {
  enter: ({ direction, reduceMotion }: GlyphMotionContext) => ({
    opacity: 0,
    transform: reduceMotion
      ? "none"
      : `translateY(${direction === "up" ? "45%" : "-45%"})`,
  }),
  visible: {
    opacity: 1,
    transform: "translateY(0%)",
  },
  exit: ({ direction, reduceMotion }: GlyphMotionContext) => ({
    opacity: 0,
    transform: reduceMotion
      ? "none"
      : `translateY(${direction === "up" ? "-45%" : "45%"})`,
  }),
}

function InlineDigitRoll({
  value,
  direction = "up",
  reduceMotion,
}: {
  value: number
  direction?: RollDirection
  reduceMotion: boolean
}) {
  const text = String(value)
  const motionContext: GlyphMotionContext = { direction, reduceMotion }
  const glyphs = Array.from(text, (character, position) => ({
    character,
    id: `glyph-${position}`,
    position,
  }))

  return (
    <span className="inline-flex items-baseline whitespace-nowrap">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {glyphs.map(({ character, id, position }) => (
          <span
            key={id}
            className={cn(
              "relative inline-block h-[1.1em] shrink-0 leading-[1.1em] [clip-path:inset(0)]",
              /\d/.test(character) && "w-[1ch] text-center"
            )}
          >
            <span className="invisible">{character}</span>
            <AnimatePresence initial={false} custom={motionContext}>
              <motion.span
                key={`${id}-${character}`}
                custom={motionContext}
                variants={GLYPH_VARIANTS}
                initial="enter"
                animate="visible"
                exit="exit"
                transition={{
                  duration: reduceMotion ? 0.12 : 0.18,
                  delay: reduceMotion ? 0 : position * 0.006,
                  ease: EASE_OUT,
                }}
                className="absolute inset-0 flex items-center justify-center leading-none"
              >
                {character}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
    </span>
  )
}

export interface LikeButtonProps
  extends Omit<React.ComponentPropsWithRef<"button">, "children" | "onChange"> {
  /** Whether the viewer has liked it, for controlled use. */
  liked?: boolean
  /** Whether it starts liked when uncontrolled. Default: false */
  defaultLiked?: boolean
  /** Called with the new state when the button is pressed. */
  onLikedChange?: (liked: boolean) => void
  /** Likes from everyone else. The viewer's own like is added on top. */
  count?: number
  /** Accessible label for the button. Default: "Like" */
  label?: string
}

export const LikeButton = React.forwardRef<HTMLButtonElement, LikeButtonProps>(
  function LikeButton(
    {
      liked: likedProp,
      defaultLiked = false,
      onLikedChange,
      count,
      label = "Like",
      className,
      onClick,
      ...rest
    },
    ref
  ) {
    const reduce = useReducedMotion() ?? false
    const [internal, setInternal] = React.useState(defaultLiked)
    const liked = likedProp ?? internal
    const [burst, setBurst] = React.useState(0)

    return (
      <button
        ref={ref}
        data-slot="like-button"
        type="button"
        aria-pressed={liked}
        aria-label={label}
        onClick={(event) => {
          onClick?.(event)
          if (event.defaultPrevented) return
          const next = !liked
          if (likedProp === undefined) setInternal(next)
          if (next) setBurst((value) => value + 1)
          onLikedChange?.(next)
        }}
        className={cn(
          "group inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm tabular-nums transition-colors duration-200 select-none",
          "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          "disabled:pointer-events-none disabled:opacity-50",
          liked && "text-rose-500 hover:text-rose-500",
          className
        )}
        {...rest}
      >
        <span className="relative inline-flex size-4 items-center justify-center">
          {burst > 0 && !reduce ? (
            <span
              key={burst}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <motion.span
                className="absolute inset-0 rounded-full border-2 border-rose-500/70"
                initial={{ opacity: 1, scale: 0.3 }}
                animate={{ opacity: 0, scale: 1.9 }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
              />
              {SPARKS.map((spark) => (
                <motion.span
                  key={spark.id}
                  className={cn(
                    "absolute top-1/2 left-1/2 rounded-full bg-rose-500",
                    spark.size
                  )}
                  style={{ translate: "-50% -50%" }}
                  initial={{ opacity: 0, x: 0, y: 0 }}
                  animate={{ opacity: [0, 1, 0], x: spark.x, y: spark.y }}
                  transition={{ ...SPARK, delay: spark.delay }}
                />
              ))}
            </span>
          ) : null}
          <motion.span
            aria-hidden="true"
            className="relative inline-flex"
            initial={false}
            animate={{ scale: liked && !reduce ? [0.7, 1] : 1 }}
            transition={SPRING_PRESS}
          >
            <Heart className="size-4" />
            <motion.span
              className="absolute inset-0 inline-flex"
              initial={false}
              animate={{
                clipPath: liked
                  ? "circle(75% at 50% 55%)"
                  : "circle(0% at 50% 55%)",
              }}
              transition={reduce ? { duration: 0 } : liked ? BLOOM : DRAIN}
            >
              <Heart className="size-4 fill-current" />
            </motion.span>
          </motion.span>
        </span>
        {count === undefined ? null : (
          <InlineDigitRoll
            value={count + (liked ? 1 : 0)}
            direction={liked ? "up" : "down"}
            reduceMotion={reduce}
          />
        )}
      </button>
    )
  }
)
