"use client"

import { Check, CircleAlert, RotateCcw } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import { cn } from "@/lib/utils"

const EASE_OUT = [0.16, 1, 0.3, 1] as const
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const

const SPRING_PRESS = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const

const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const

export type ImageGenerationStatus =
  | "queued"
  | "generating"
  | "refining"
  | "complete"
  | "error"

export const imageGenerationMessages = {
  queued: "Waiting to generate",
  generating: "Generating image",
  refining: "Refining details",
  complete: "Image ready",
  error: "Generation failed",
  labelWithPrompt: "{status}: {prompt}",
  quotedPrompt: "“{prompt}”",
  retry: "Try again",
}

export type ImageGenerationMessages = typeof imageGenerationMessages

export interface ImageGenerationProps {
  /** The completed media. Pass an img, canvas, video, or custom preview. */
  children?: ReactNode
  /** Generation stage. Sets the dither overlay, media blur and status line. Default: "generating" */
  status?: ImageGenerationStatus
  /** Accessible description. Defaults to a description derived from prompt. */
  label?: string
  /** The prompt, shown in quotes under the status line. */
  prompt?: string
  /** Badge in the top right corner. Default: "1024 × 1024" */
  resolution?: string
  /** CSS aspect ratio reserved before generated media is available. Default: "1 / 1" */
  aspectRatio?: CSSProperties["aspectRatio"]
  /** "compact" caps the width at 208px, "fluid" fills the container. Default: "compact" */
  size?: "compact" | "fluid"
  /** Lets the active dither cluster follow fine-pointer movement. Default: true */
  interactive?: boolean
  /** Replaces the built-in status line text for the current status. */
  statusText?: string
  /** Shows the status line under the media. Default: true */
  showStatus?: boolean
  /** Called from the retry button, which shows only when status is "error". */
  onRetry?: () => void
  /** Override any built-in string. */
  labels?: Partial<ImageGenerationMessages>
  /** Classes merged onto the root element. */
  className?: string
  /** Classes merged onto the layer that holds the media. */
  mediaClassName?: string
  /** Classes merged onto the status line. */
  statusClassName?: string
}

const MEDIA_STATE: Record<
  ImageGenerationStatus,
  { filter: string; opacity: number; scale: number }
> = {
  queued: { filter: "blur(4px) saturate(0.75)", opacity: 0, scale: 1.02 },
  generating: { filter: "blur(3px) saturate(0.85)", opacity: 0, scale: 1.015 },
  refining: {
    filter: "blur(1.5px) saturate(0.95)",
    opacity: 0.62,
    scale: 1.005,
  },
  complete: { filter: "blur(0px) saturate(1)", opacity: 1, scale: 1 },
  error: { filter: "blur(2px) saturate(0.5)", opacity: 0.28, scale: 1 },
}

const OVERLAY_OPACITY: Record<ImageGenerationStatus, number> = {
  queued: 1,
  generating: 1,
  refining: 0.48,
  complete: 0,
  error: 0,
}

const DOT_GAP = 10
const TWO_PI = Math.PI * 2

function formatTemplate(
  template: string,
  values?: Record<string, string | number>
) {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name]
    return value === undefined ? match : String(value)
  })
}

function useHoverCapable() {
  const [canHover, setCanHover] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () => setCanHover(mq.matches)
    update()
    mq.addEventListener?.("change", update)
    return () => mq.removeEventListener?.("change", update)
  }, [])

  return canHover
}

function IconSwap({
  id,
  children,
  className,
}: {
  id: string
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion() ?? false

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        initial={
          reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }
        }
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={
          reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "blur(2px)" }
        }
        transition={reduce ? { duration: 0.12 } : SPRING_SWAP}
        className={cn("grid place-items-center", className)}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

function DitherMark({
  status,
  reduce,
}: {
  status: ImageGenerationStatus
  reduce: boolean
}) {
  if (status === "complete") {
    return <Check aria-hidden="true" className="size-3.5" />
  }

  if (status === "error") {
    return <CircleAlert aria-hidden="true" className="size-3.5" />
  }

  return (
    <motion.span
      aria-hidden="true"
      animate={reduce ? undefined : { rotate: 360 }}
      transition={{
        duration: 2.4,
        ease: EASE_IN_OUT,
        repeat: Number.POSITIVE_INFINITY,
      }}
      className="grid size-3.5 grid-cols-2 place-items-center gap-0.5"
    >
      <span className="size-1 rounded-[1px] bg-current" />
      <span className="size-1 rounded-[1px] bg-current opacity-55" />
      <span className="size-1 rounded-[1px] bg-current opacity-55" />
      <span className="size-1 rounded-[1px] bg-current" />
    </motion.span>
  )
}

function DitherField({
  interactive,
  reduce,
  status,
}: {
  interactive: boolean
  reduce: boolean
  status: ImageGenerationStatus
}) {
  const canHover = useHoverCapable()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    let frame = 0
    let width = 0
    let height = 0
    let dotColor = "currentColor"
    const pointer = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      inside: false,
    }
    const pointerEnabled = interactive && canHover && !reduce

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height)

      if (!pointer.inside) {
        pointer.targetX =
          width / 2 + (reduce ? 0 : Math.sin(time / 1700) * width * 0.12)
        pointer.targetY =
          height / 2 + (reduce ? 0 : Math.cos(time / 2100) * height * 0.1)
      }

      const follow = reduce ? 1 : pointer.inside ? 0.16 : 0.045
      pointer.x += (pointer.targetX - pointer.x) * follow
      pointer.y += (pointer.targetY - pointer.y) * follow

      const radius = Math.min(width, height) * 0.38
      const columns = Math.ceil(width / DOT_GAP) + 1
      const rows = Math.ceil(height / DOT_GAP) + 1
      const offsetX = (width - (columns - 1) * DOT_GAP) / 2
      const offsetY = (height - (rows - 1) * DOT_GAP) / 2

      context.fillStyle = dotColor

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const anchorX = offsetX + column * DOT_GAP
          const anchorY = offsetY + row * DOT_GAP
          const deltaX = anchorX - pointer.x
          const deltaY = anchorY - pointer.y
          const distance = Math.hypot(deltaX, deltaY)
          const proximity = Math.max(0, 1 - distance / radius)
          const influence = proximity * proximity * (3 - 2 * proximity)
          const displacement = influence * influence * 9
          const directionX = distance > 0 ? deltaX / distance : 0
          const directionY = distance > 0 ? deltaY / distance : 0
          const x = anchorX + directionX * displacement
          const y = anchorY + directionY * displacement
          const dotRadius = 0.65 + influence * 0.85

          context.globalAlpha = 0.17 + influence * 0.72
          context.beginPath()
          context.arc(x, y, dotRadius, 0, TWO_PI)
          context.fill()
        }
      }

      context.globalAlpha = 1
      if (!reduce) frame = window.requestAnimationFrame(draw)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width || canvas.clientWidth || 208
      height = rect.height || canvas.clientHeight || 208
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      dotColor = window.getComputedStyle(canvas).color
      pointer.x = width / 2
      pointer.y = height / 2
      pointer.targetX = pointer.x
      pointer.targetY = pointer.y
      if (reduce) draw(0)
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!pointerEnabled) return
      const rect = canvas.getBoundingClientRect()
      pointer.inside = true
      pointer.targetX = event.clientX - rect.left
      pointer.targetY = event.clientY - rect.top
    }

    const handlePointerLeave = () => {
      pointer.inside = false
    }

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(resize)

    resize()
    resizeObserver?.observe(canvas)
    canvas.addEventListener("pointermove", handlePointerMove, { passive: true })
    canvas.addEventListener("pointerleave", handlePointerLeave)
    draw(0)

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      canvas.removeEventListener("pointermove", handlePointerMove)
      canvas.removeEventListener("pointerleave", handlePointerLeave)
    }
  }, [canHover, interactive, reduce])

  return (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={{ opacity: OVERLAY_OPACITY[status] }}
      transition={{ duration: reduce ? 0 : 0.4, ease: EASE_OUT }}
      className="absolute inset-0 overflow-hidden bg-muted"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full text-foreground"
      />
    </motion.div>
  )
}

/**
 * Staged AI image generation surface with an interactive halftone dither
 * field, progressive media reveal, resolution pill, status readout, and retry.
 */
export function ImageGeneration({
  children,
  status = "generating",
  label,
  prompt,
  resolution = "1024 × 1024",
  aspectRatio = "1 / 1",
  size = "compact",
  interactive = true,
  statusText,
  showStatus = true,
  onRetry,
  labels,
  className,
  mediaClassName,
  statusClassName,
}: ImageGenerationProps) {
  const reduce = useReducedMotion() ?? false
  const t = useCallback(
    (
      key: keyof ImageGenerationMessages,
      values?: Record<string, string | number>
    ) => formatTemplate(labels?.[key] ?? imageGenerationMessages[key], values),
    [labels]
  )

  const active =
    status === "queued" || status === "generating" || status === "refining"
  const mediaState = MEDIA_STATE[status]
  const resolvedStatusText = statusText ?? t(status)
  const resolvedLabel =
    label ??
    (prompt
      ? t("labelWithPrompt", { status: resolvedStatusText, prompt })
      : resolvedStatusText)

  return (
    <div
      data-slot="image-generation"
      data-state={status}
      aria-busy={active}
      className={cn("w-full", className)}
    >
      <div className={cn("w-full", size === "compact" && "mx-auto max-w-52")}>
        <div
          role="img"
          aria-label={resolvedLabel}
          style={{ aspectRatio }}
          className="relative isolate w-full overflow-hidden rounded-2xl bg-muted"
        >
          <motion.div
            aria-hidden={children ? undefined : true}
            initial={false}
            animate={
              reduce
                ? { opacity: mediaState.opacity }
                : {
                    filter: mediaState.filter,
                    opacity: mediaState.opacity,
                    scale: mediaState.scale,
                  }
            }
            transition={
              reduce ? { duration: 0 } : { duration: 0.4, ease: EASE_OUT }
            }
            className={cn(
              "absolute inset-0 [&>*]:size-full [&>*]:object-cover [&_img]:size-full [&_img]:object-cover",
              mediaClassName
            )}
          >
            {children}
          </motion.div>

          <AnimatePresence initial={false}>
            {active ? (
              <motion.div
                key="dither-field"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.25, ease: EASE_OUT }}
                className="absolute inset-0"
              >
                <DitherField
                  interactive={interactive}
                  reduce={reduce}
                  status={status}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          {resolution ? (
            <span className="absolute top-2 right-2 z-10 rounded-full bg-background/75 px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
              {resolution}
            </span>
          ) : null}
        </div>

        {showStatus || prompt ? (
          <div className="mt-3 text-left">
            {showStatus ? (
              <div
                aria-live="polite"
                className={cn(
                  "flex min-h-5 items-center gap-2 text-sm font-medium text-foreground",
                  status === "error" && "text-destructive",
                  statusClassName
                )}
              >
                <IconSwap id={active ? "active" : status}>
                  <DitherMark status={status} reduce={reduce} />
                </IconSwap>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={resolvedStatusText}
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -4 }}
                    transition={{
                      duration: reduce ? 0 : 0.15,
                      ease: EASE_OUT,
                    }}
                  >
                    {resolvedStatusText}
                  </motion.span>
                </AnimatePresence>
              </div>
            ) : null}
            {prompt ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {t("quotedPrompt", { prompt })}
              </p>
            ) : null}
          </div>
        ) : null}

        {status === "error" && onRetry ? (
          <motion.button
            type="button"
            onClick={onRetry}
            whileTap={reduce ? undefined : { scale: 0.96 }}
            transition={SPRING_PRESS}
            className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {t("retry")}
          </motion.button>
        ) : null}
      </div>
    </div>
  )
}
