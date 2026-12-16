"use client"

import * as React from "react"
import {
  isMotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"

import { cn } from "@/lib/utils"

const SPRING_GLIDE = { stiffness: 700, damping: 50, mass: 0.5 } as const
const DEFAULT_COLORS = ["#6366f1", "#a5f3fc", "#1e1b4b"] as const

interface OrbFrame {
  activity: number
  colors: readonly [string, string, string]
  speed: number
  animated: boolean
}

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`

const FRAGMENT_SHADER = `
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_activity;
uniform vec3 u_base;
uniform vec3 u_light;
uniform vec3 u_dark;

float hash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                 mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                 mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  return noise(p) * 0.57 + noise(p * 2.03 + 7.2) * 0.28 + noise(p * 4.07 + 3.1) * 0.15;
}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - u_resolution) / min(u_resolution.x, u_resolution.y);
  float t = u_time * 0.38;
  float angle = atan(p.y, p.x);
  float breath = sin(u_time * 1.4) * 0.008;
  float ripple = sin(angle * 3.0 + t * 2.1) * 0.55
               + sin(angle * 5.0 - t * 1.7) * 0.30
               + sin(angle * 2.0 + t) * 0.15;
  p /= 0.91 + breath + u_activity * 0.025
       + ripple * (0.004 + u_activity * 0.024);
  float r2 = dot(p, p);
  float aa = 3.0 / min(u_resolution.x, u_resolution.y);
  float alpha = 1.0 - smoothstep(1.0 - aa, 1.0, r2);
  if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 normal = vec3(p, sqrt(max(0.0, 1.0 - r2)));
  vec3 flow = vec3(normal.xy * 1.65, normal.z * 1.4);
  flow.xy += vec2(sin(normal.y * 2.6 + t), cos(normal.x * 2.3 - t * 0.8))
             * (0.25 + u_activity * 0.22);
  vec3 warp = vec3(noise(flow + vec3(0.0, t, t * 0.3)),
                   noise(flow + vec3(4.7, -t * 0.7, t)),
                   noise(flow + vec3(t * 0.5, 9.2, -t))) - 0.5;
  float pigment = fbm(flow + warp * 1.4 + vec3(t * 0.3, -t * 0.2, t * 0.4));
  float fold = normal.x * 0.50 + normal.y * 0.32
             + sin(normal.y * 2.6 - t) * 0.30 + (pigment - 0.5) * 0.65;
  float shadow = smoothstep(-0.30, 0.42, fold);
  vec3 color = mix(u_dark, u_base, shadow);
  color = mix(color, u_light, smoothstep(0.40, 0.82, pigment) * 0.34);
  float diffuse = max(0.0, dot(normal, normalize(vec3(-0.4, 0.65, 1.0))));
  color *= 0.64 + 0.46 * diffuse;
  float shine = exp(-pow((fold + 0.06) * 8.0, 2.0)) * pow(normal.z, 0.65);
  float innerLight = exp(-pow((fold - 0.28) * 4.0, 2.0)) * normal.z;
  color = mix(color, u_light, innerLight * (0.18 + u_activity * 0.16));
  color = mix(color, mix(u_light, vec3(1.0), 0.55), shine * 0.78);
  float gleam = pow(max(0.0, dot(normal, normalize(vec3(-0.45, 0.55, 1.0)))), 24.0);
  color += gleam * 0.16;
  float rim = pow(1.0 - normal.z, 3.0);
  color = mix(color, u_light, rim * (0.36 + 0.25 * max(0.0, -normal.x)));
  float grain = hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5;
  color += grain * 0.032;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), alpha);
}
`

function hexToRgb(hex: string) {
  const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(hex)
  const normalized = short
    ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`
    : hex
  if (!/^#[\da-f]{6}$/i.test(normalized)) {
    throw new Error("VoiceOrb colors must be #RGB or #RRGGBB hex colors.")
  }
  const value = Number.parseInt(normalized.slice(1), 16)
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  ] as const
}

function createOrbRenderer(
  canvas: HTMLCanvasElement,
  read: () => OrbFrame,
  onError: (error: Error) => void
) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  })
  if (!gl) throw new Error("WebGL is unavailable in this browser.")

  let disposed = false
  let frame = 0
  let elapsed = 0
  let previous = 0
  let visible = true
  let lost = false
  let failed = false
  let program: WebGLProgram | null = null
  let buffer: WebGLBuffer | null = null
  let shaders: WebGLShader[] = []
  let uniforms: Record<string, WebGLUniformLocation | null> = {}
  let palette: OrbFrame["colors"] | null = null
  let size = { width: canvas.clientWidth, height: canvas.clientHeight }

  const destroy = () => {
    if (buffer) gl.deleteBuffer(buffer)
    if (program) gl.deleteProgram(program)
    for (const shader of shaders) gl.deleteShader(shader)
    buffer = null
    program = null
    shaders = []
  }

  const initialize = () => {
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)
      if (!shader) throw new Error("Could not allocate an orb shader.")
      shaders.push(shader)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(
          gl.getShaderInfoLog(shader) || "Could not compile the orb shader."
        )
      }
      return shader
    }

    const vertex = compile(gl.VERTEX_SHADER, VERTEX_SHADER)
    const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    program = gl.createProgram()
    if (!program) throw new Error("Could not allocate the orb program.")
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(
        gl.getProgramInfoLog(program) || "Could not link the orb program."
      )
    }

    gl.useProgram(program)
    buffer = gl.createBuffer()
    if (!buffer) throw new Error("Could not allocate the orb buffer.")
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )
    const attribute = gl.getAttribLocation(program, "a_position")
    gl.enableVertexAttribArray(attribute)
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0)
    uniforms = Object.fromEntries(
      [
        "u_resolution",
        "u_time",
        "u_activity",
        "u_base",
        "u_light",
        "u_dark",
      ].map((name) => [
        name,
        gl.getUniformLocation(program as WebGLProgram, name),
      ])
    )
    palette = null
  }

  const pause = () => {
    cancelAnimationFrame(frame)
    frame = 0
    previous = 0
  }

  const draw = (now: number) => {
    frame = 0
    if (disposed || lost || !visible || document.hidden) {
      previous = 0
      return
    }
    try {
      const state = read()
      if (state.animated && previous) {
        elapsed +=
          Math.min(0.05, (now - previous) / 1000) *
          state.speed *
          (1 + state.activity * 0.6)
      }
      previous = state.animated ? now : 0
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(size.width * dpr))
      const height = Math.max(1, Math.round(size.height * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
      gl.uniform2f(uniforms.u_resolution ?? null, width, height)
      gl.uniform1f(uniforms.u_time ?? null, elapsed)
      gl.uniform1f(uniforms.u_activity ?? null, state.activity)
      if (
        !palette ||
        palette.some((color, index) => color !== state.colors[index])
      ) {
        const colors = state.colors.map(hexToRgb)
        gl.uniform3fv(uniforms.u_base ?? null, colors[0])
        gl.uniform3fv(uniforms.u_light ?? null, colors[1])
        gl.uniform3fv(uniforms.u_dark ?? null, colors[2])
        palette = state.colors
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      if (state.animated) frame = requestAnimationFrame(draw)
    } catch (error) {
      failed = true
      pause()
      onError(error instanceof Error ? error : new Error(String(error)))
    }
  }

  const requestDraw = () => {
    if (!disposed && !lost && !failed && visible && !document.hidden && !frame) {
      frame = requestAnimationFrame(draw)
    }
  }

  const visibility = () => {
    if (document.hidden) pause()
    else requestDraw()
  }

  const contextLost = (event: Event) => {
    event.preventDefault()
    lost = true
    pause()
  }

  const contextRestored = () => {
    try {
      destroy()
      initialize()
      lost = false
      requestDraw()
    } catch (error) {
      onError(error instanceof Error ? error : new Error(String(error)))
    }
  }

  try {
    initialize()
  } catch (error) {
    destroy()
    throw error
  }

  const resize = new ResizeObserver(([entry]) => {
    if (entry) {
      size = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }
    }
    requestDraw()
  })
  resize.observe(canvas)

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true
    if (visible) requestDraw()
    else pause()
  })
  intersection.observe(canvas)

  canvas.addEventListener("webglcontextlost", contextLost)
  canvas.addEventListener("webglcontextrestored", contextRestored)
  document.addEventListener("visibilitychange", visibility)
  requestDraw()

  return {
    requestDraw,
    dispose: () => {
      disposed = true
      pause()
      resize.disconnect()
      intersection.disconnect()
      canvas.removeEventListener("webglcontextlost", contextLost)
      canvas.removeEventListener("webglcontextrestored", contextRestored)
      document.removeEventListener("visibilitychange", visibility)
      destroy()
    },
  }
}

export type VoiceOrbProps = Omit<
  React.ComponentProps<"div">,
  "children" | "onError"
> & {
  /** Normalized voice activity from 0 to 1, or a MotionValue to avoid re-renders. */
  activity?: number | MotionValue<number>
  /** Optional caller-owned Web Audio AnalyserNode. */
  analyser?: AnalyserNode | null
  /** Base pigment, highlight, and shadow as #RGB or #RRGGBB hex colors. */
  colors?: readonly [string, string, string]
  /** Pause the shader while keeping the current frame visible. Default: true */
  active?: boolean
  /** Animation speed multiplier. Default: 1 */
  speed?: number
  /** Fallback text if WebGL is unavailable. */
  unavailableLabel?: string
  onError?: (error: Error) => void
}

const clampLevel = (value: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0

export function VoiceOrb({
  activity = 0,
  analyser = null,
  colors = DEFAULT_COLORS,
  active = true,
  speed = 1,
  unavailableLabel = "Orb rendering unavailable",
  onError,
  className,
  style,
  "aria-label": label,
  ...props
}: VoiceOrbProps) {
  const reducedMotion = useReducedMotion()
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const rendererRef = React.useRef<ReturnType<typeof createOrbRenderer> | null>(
    null
  )
  const [error, setError] = React.useState<Error | null>(null)
  const target = useMotionValue(0)
  const smooth = useSpring(target, SPRING_GLIDE)
  const transform = useTransform(
    smooth,
    (value) =>
      `translate3d(0, ${-value * 2}px, 0) scale(${1 + value * 0.04}, ${1 - value * 0.018})`
  )

  const latest = React.useRef({
    activity,
    analyser,
    colors,
    active,
    speed,
    reducedMotion,
    onError,
  })

  React.useLayoutEffect(() => {
    latest.current = {
      activity,
      analyser,
      colors,
      active,
      speed,
      reducedMotion,
      onError,
    }
    const val =
      active && !reducedMotion
        ? clampLevel(isMotionValue(activity) ? activity.get() : activity)
        : 0
    if (reducedMotion) {
      smooth.jump(0)
      target.set(0)
    } else {
      target.set(val)
    }
    rendererRef.current?.requestDraw()
  })

  React.useEffect(() => {
    if (!isMotionValue(activity)) return
    return activity.on("change", (val) => {
      if (latest.current.active && !latest.current.reducedMotion) {
        target.set(clampLevel(val))
      }
      rendererRef.current?.requestDraw()
    })
  }, [activity, target])

  React.useEffect(
    () => smooth.on("change", () => rendererRef.current?.requestDraw()),
    [smooth]
  )

  React.useEffect(() => {
    const element = canvasRef.current
    if (!element) return
    let sample: Uint8Array<ArrayBuffer> | null = null
    let audioSource: AnalyserNode | null = null
    const handleFailure = (failure: Error) => {
      setError(failure)
      latest.current.onError?.(failure)
    }
    try {
      rendererRef.current = createOrbRenderer(
        element,
        () => {
          const current = latest.current
          if (current.analyser && current.active && !current.reducedMotion) {
            if (
              audioSource !== current.analyser ||
              sample?.length !== current.analyser.fftSize
            ) {
              audioSource = current.analyser
              sample = new Uint8Array(new ArrayBuffer(current.analyser.fftSize))
            }
            if (sample) {
              current.analyser.getByteTimeDomainData(sample)
              let sum = 0
              for (const byte of sample) sum += ((byte - 128) / 128) ** 2
              target.set(clampLevel(Math.sqrt(sum / sample.length) * 3))
            }
          }
          return {
            activity:
              current.active && !current.reducedMotion
                ? clampLevel(smooth.get())
                : 0,
            colors: current.colors,
            speed: Number.isFinite(current.speed)
              ? Math.max(0, current.speed)
              : 1,
            animated:
              current.active &&
              !current.reducedMotion &&
              (current.speed > 0 || !!current.analyser),
          }
        },
        handleFailure
      )
    } catch (failure) {
      handleFailure(
        failure instanceof Error ? failure : new Error(String(failure))
      )
    }
    return () => {
      rendererRef.current?.dispose()
      rendererRef.current = null
    }
  }, [smooth, target])

  return (
    <div
      data-slot="voice-orb"
      data-render-state={error ? "error" : "ready"}
      role="img"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("relative aspect-square w-48 shrink-0", className)}
      style={style}
      {...props}
    >
      {error ? (
        <div className="flex size-full items-center justify-center rounded-full border border-border bg-card p-6 text-center text-xs text-muted-foreground">
          {unavailableLabel}
        </div>
      ) : (
        <motion.div
          className="size-full"
          style={{ transform: reducedMotion ? "none" : transform }}
        >
          <canvas ref={canvasRef} className="block size-full" />
        </motion.div>
      )}
    </div>
  )
}
