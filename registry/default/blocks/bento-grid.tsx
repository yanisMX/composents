import * as React from "react"
import { ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"

export interface BentoGridProps extends React.ComponentProps<"div"> {
  columns?: 2 | 3
}

export function BentoGrid({
  children,
  className,
  columns = 3,
  ...props
}: BentoGridProps) {
  return (
    <div
      data-slot="bento-grid"
      className={cn(
        "grid w-full auto-rows-[minmax(14rem,auto)] gap-4",
        columns === 3 ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export interface BentoCardProps extends React.ComponentProps<"div"> {
  title: string
  description: string
  icon?: React.ReactNode
  header?: React.ReactNode
  href?: string
  cta?: string
}

export function BentoCard({
  title,
  description,
  icon,
  header,
  href,
  cta = "Explorer",
  className,
  ...props
}: BentoCardProps) {
  return (
    <div
      data-slot="bento-card"
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:border-brand/40 hover:shadow-[0_12px_40px_-16px_var(--brand)]",
        className
      )}
      {...props}
    >
      {header && (
        <div className="relative mb-4 flex-1 overflow-hidden rounded-xl border border-border/70 bg-muted/40">
          {header}
        </div>
      )}
      <div className="relative z-10 flex flex-col gap-1.5">
        {icon && (
          <div className="mb-1 inline-flex size-9 items-center justify-center rounded-lg border border-border bg-secondary/70 text-foreground transition-colors group-hover:border-brand/40 group-hover:text-brand">
            {icon}
          </div>
        )}
        <h3 className="text-base font-semibold tracking-tight text-card-foreground">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        {href && (
          <a
            href={href}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand transition-transform group-hover:translate-x-0.5"
          >
            {cta}
            <ArrowUpRight className="size-3.5" />
          </a>
        )}
      </div>
    </div>
  )
}
