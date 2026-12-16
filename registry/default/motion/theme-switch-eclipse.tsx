"use client"

// Adapted from Arc UI (MIT License, https://uiarc.dev/components/theme-switch-eclipse) — normalized for @composents

import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"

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
  iconWrap: "relative inline-grid size-5 shrink-0 place-items-center",
  settled:
    "transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none",
  icon: "absolute grid size-[18px] place-items-center",
  label: "whitespace-nowrap",
} as const

export type Theme = "light" | "dark"

export interface ThemeSwitchEclipseProps {
  theme: Theme
  onThemeChange: (next: Theme) => void
  /** Accessible name. Defaults to the action it performs. */
  label?: string
  /** Visible text beside the icon. */
  text?: string
  iconOnly?: boolean
  className?: string
}

/** Rotation and scale ride the spring; opacity and blur tween so the blur never overshoots below zero. */
const iconSpring = {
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
const iconExit = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.standard],
} as const
const blur = `blur(${motionTokens.blur.subtle}px)`

/** Sweeps the next appearance across the page as a disc, entering from the right for dark and from the left for light.
 *  Browsers without view transitions, and people who prefer reduced motion, get the change at once. */
function eclipse(next: Theme, apply: () => void, reduced: boolean) {
  if (reduced || typeof document.startViewTransition !== "function") {
    apply()
    return
  }
  const style = document.createElement("style")
  style.textContent =
    "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}"
  document.head.append(style)
  const transition = document.startViewTransition(() => flushSync(apply))
  const from = next === "dark" ? "150%" : "-50%"
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0% at ${from} 50%)`, "circle(150% at 50% 50%)"] },
        {
          duration: 620,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      )
    })
    .catch(() => {})
  transition.finished.finally(() => style.remove())
}

/** A stored preference usually reaches the theme prop just after hydration. That correction swaps the icon in place;
 *  only changes after the first painted frames animate, so a page that loads in dark mode never spins its switches. */
function useSettled() {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setSettled(true))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])
  return settled
}

/** Both icons turn the same way (clockwise into dark, back out of it), so the swap reads as one rotation rather than two fades. */
function ThemeIcon({
  theme,
  reduced,
  settled,
}: {
  theme: Theme
  reduced: boolean
  settled: boolean
}) {
  const Icon = theme === "light" ? Sun : Moon
  const angle = theme === "light" ? 30 : -30
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={theme}
        className={styles.icon}
        initial={
          !settled
            ? false
            : reduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.7, rotate: angle, filter: blur }
        }
        animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
        exit={
          !settled
            ? { opacity: 0, transition: { duration: 0 } }
            : reduced
              ? {
                  opacity: 0,
                  transition: { duration: motionTokens.duration.instant },
                }
              : {
                  opacity: 0,
                  scale: 0.7,
                  rotate: angle,
                  filter: blur,
                  transition: iconExit,
                }
        }
        transition={
          reduced ? { duration: motionTokens.duration.instant } : iconSpring
        }
        aria-hidden="true"
      >
        <Icon size={16} strokeWidth={1.75} />
      </motion.span>
    </AnimatePresence>
  )
}

export function ThemeSwitchEclipse({
  theme,
  onThemeChange,
  label,
  text = "Switch theme",
  iconOnly = false,
  className,
}: ThemeSwitchEclipseProps) {
  const reduced = useReducedMotion() ?? false
  const settled = useSettled()
  const next = theme === "light" ? "dark" : "light"

  return (
    <Button
      type="button"
      size={iconOnly ? "icon" : "default"}
      variant="outline"
      className={className}
      data-theme={theme}
      aria-label={label ?? `Switch to ${next} mode`}
      aria-pressed={theme === "dark"}
      onClick={() => eclipse(next, () => onThemeChange(next), reduced)}
    >
      <span
        className={cn(
          styles.iconWrap,
          settled && styles.settled,
          theme === "dark" && "-translate-x-0.5"
        )}
      >
        <ThemeIcon theme={theme} reduced={reduced} settled={settled} />
      </span>
      {!iconOnly && <span className={styles.label}>{text}</span>}
    </Button>
  )
}
