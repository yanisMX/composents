import * as React from "react"
import { TrendingDown, TrendingUp } from "lucide-react"

import { cn } from "@/lib/utils"

export interface StatItem {
  label: string
  value: string
  delta?: string
  trend?: "up" | "down"
  icon?: React.ReactNode
}

export interface StatsBannerProps {
  items: StatItem[]
  className?: string
}

export function StatsBanner({ items, className }: StatsBannerProps) {
  return (
    <div
      data-slot="stats-banner"
      className={cn(
        "grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
        className
      )}
    >
      {items.map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition-colors hover:border-brand/40"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
            <span>{stat.label}</span>
            {stat.icon && (
              <span className="inline-flex size-7 items-center justify-center rounded-lg bg-secondary text-foreground [&_svg]:size-3.5">
                {stat.icon}
              </span>
            )}
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {stat.value}
            </span>
            {stat.delta && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                  stat.trend === "down"
                    ? "bg-destructive/15 text-destructive"
                    : "bg-brand/15 text-brand"
                )}
              >
                {stat.trend === "down" ? (
                  <TrendingDown className="size-3" />
                ) : (
                  <TrendingUp className="size-3" />
                )}
                {stat.delta}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
