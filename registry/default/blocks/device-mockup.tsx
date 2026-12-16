import * as React from "react"

import { cn } from "@/lib/utils"

export interface MacbookMockupProps {
  children?: React.ReactNode
  url?: string
  className?: string
  screenClassName?: string
}

export function MacbookMockup({
  children,
  url = "composents.dev",
  className,
  screenClassName,
}: MacbookMockupProps) {
  return (
    <div className={cn("mx-auto w-full max-w-3xl select-none", className)}>
      <div className="relative rounded-t-2xl border border-zinc-700/80 bg-zinc-950 p-2.5 shadow-2xl">
        <div className="mb-2 flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-rose-500/80" />
            <span className="size-2.5 rounded-full bg-amber-400/80" />
            <span className="size-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <div className="flex h-5 min-w-44 items-center justify-center rounded-md border border-white/10 bg-white/5 px-3 text-[11px] font-mono text-zinc-400">
            {url}
          </div>
          <div className="w-10" />
        </div>
        <div
          className={cn(
            "relative overflow-hidden rounded-lg border border-white/10 bg-background text-foreground aspect-[16/10]",
            screenClassName
          )}
        >
          {children}
        </div>
      </div>
      <div className="relative mx-auto h-3.5 w-[104%] -ml-[2%] rounded-b-xl bg-gradient-to-b from-zinc-300 via-zinc-400 to-zinc-500 dark:from-zinc-700 dark:via-zinc-800 dark:to-zinc-900 shadow-lg">
        <div className="mx-auto h-1.5 w-20 rounded-b-md bg-zinc-500/70 dark:bg-zinc-600/80" />
      </div>
    </div>
  )
}

export interface IphoneMockupProps {
  children?: React.ReactNode
  className?: string
  screenClassName?: string
}

export function IphoneMockup({
  children,
  className,
  screenClassName,
}: IphoneMockupProps) {
  return (
    <div
      className={cn(
        "relative mx-auto w-[270px] rounded-[2.6rem] border-[7px] border-zinc-900 bg-zinc-950 p-2 shadow-2xl ring-1 ring-white/15",
        className
      )}
    >
      <div className="pointer-events-none absolute top-3.5 left-1/2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
      <div
        className={cn(
          "relative overflow-hidden rounded-[2rem] bg-background text-foreground aspect-[9/19.2]",
          screenClassName
        )}
      >
        {children}
      </div>
      <div className="pointer-events-none absolute bottom-3.5 left-1/2 z-20 h-1 w-24 -translate-x-1/2 rounded-full bg-foreground/30" />
    </div>
  )
}
