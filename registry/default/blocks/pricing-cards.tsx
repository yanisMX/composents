import * as React from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export interface PricingTier {
  id: string
  name: string
  description: string
  monthlyPrice: number
  yearlyPrice: number
  badge?: string
  highlighted?: boolean
  ctaLabel?: string
  features: string[]
}

export interface PricingCardsProps {
  tiers: PricingTier[]
  currency?: string
  defaultBilling?: "monthly" | "yearly"
  onSelectTier?: (tier: PricingTier, billing: "monthly" | "yearly") => void
  className?: string
}

export function PricingCards({
  tiers,
  currency = "€",
  defaultBilling = "yearly",
  onSelectTier,
  className,
}: PricingCardsProps) {
  const [billing, setBilling] = React.useState<"monthly" | "yearly">(
    defaultBilling
  )

  return (
    <div className={cn("w-full space-y-8", className)}>
      <div className="flex justify-center">
        <div
          role="group"
          aria-label="Facturation"
          className="inline-flex items-center rounded-full border border-border bg-muted/60 p-1"
        >
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-medium transition-all cursor-pointer",
              billing === "monthly"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => setBilling("yearly")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all cursor-pointer",
              billing === "yearly"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Annuel
            <span className="rounded-full bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand">
              -20%
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {tiers.map((tier) => {
          const price =
            billing === "monthly" ? tier.monthlyPrice : tier.yearlyPrice

          return (
            <div
              key={tier.id}
              className={cn(
                "relative flex flex-col justify-between rounded-2xl border p-6 transition-all",
                tier.highlighted
                  ? "border-brand/60 bg-card shadow-[0_16px_50px_-20px_var(--brand)] ring-1 ring-brand/30"
                  : "border-border bg-card/70"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold tracking-tight">
                    {tier.name}
                  </h3>
                  {tier.badge && (
                    <Badge variant={tier.highlighted ? "brand" : "secondary"}>
                      {tier.badge}
                    </Badge>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {tier.description}
                </p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">
                    {price === 0 ? "Gratuit" : `${price}${currency}`}
                  </span>
                  {price > 0 && (
                    <span className="text-xs text-muted-foreground">/mois</span>
                  )}
                </div>

                <ul className="mt-6 space-y-2.5 text-sm">
                  {tier.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-muted-foreground"
                    >
                      <Check className="mt-0.5 size-4 shrink-0 text-brand" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="mt-8 w-full"
                variant={tier.highlighted ? "glow" : "outline"}
                onClick={() => onSelectTier?.(tier, billing)}
              >
                {tier.ctaLabel ?? "Choisir ce plan"}
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
