import * as React from "react"
import { ArrowRight, Sparkles } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export interface HeroSectionProps {
  badge?: string
  title: React.ReactNode
  description: string
  primaryCta?: { label: string; href?: string; onClick?: () => void }
  secondaryCta?: { label: string; href?: string; onClick?: () => void }
  footnote?: string
  visual?: React.ReactNode
  className?: string
}

export function HeroSection({
  badge = "Nouveau • Registry v1.0",
  title,
  description,
  primaryCta = { label: "Commencer gratuitement" },
  secondaryCta = { label: "Voir la démo" },
  footnote,
  visual,
  className,
}: HeroSectionProps) {
  return (
    <section
      data-slot="hero-section"
      className={cn(
        "relative w-full overflow-hidden rounded-3xl border border-border bg-card px-6 py-14 text-center sm:px-12 sm:py-20",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
      />
      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center">
        {badge && (
          <Badge variant="brand" className="mb-5 px-3 py-1">
            <Sparkles className="size-3" />
            {badge}
          </Badge>
        )}
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {primaryCta &&
            (primaryCta.href ? (
              <Button variant="glow" size="lg" asChild>
                <a href={primaryCta.href}>
                  {primaryCta.label}
                  <ArrowRight className="size-4" />
                </a>
              </Button>
            ) : (
              <Button variant="glow" size="lg" onClick={primaryCta.onClick}>
                {primaryCta.label}
                <ArrowRight className="size-4" />
              </Button>
            ))}

          {secondaryCta &&
            (secondaryCta.href ? (
              <Button variant="outline" size="lg" asChild>
                <a href={secondaryCta.href}>{secondaryCta.label}</a>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="lg"
                onClick={secondaryCta.onClick}
              >
                {secondaryCta.label}
              </Button>
            ))}
        </div>

        {footnote && (
          <p className="mt-5 text-xs text-muted-foreground">{footnote}</p>
        )}

        {visual && <div className="mt-10 w-full">{visual}</div>}
      </div>
    </section>
  )
}
