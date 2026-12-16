import * as React from "react"
import { Menu, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export interface NavbarLink {
  label: string
  href: string
}

export interface NavbarProps {
  brand: React.ReactNode
  links: NavbarLink[]
  ctaLabel?: string
  ctaHref?: string
  onCtaClick?: () => void
  secondaryLabel?: string
  onSecondaryClick?: () => void
  className?: string
}

export function Navbar({
  brand,
  links,
  ctaLabel = "Démarrer",
  ctaHref,
  onCtaClick,
  secondaryLabel = "Connexion",
  onSecondaryClick,
  className,
}: NavbarProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <header
      data-slot="navbar"
      className={cn(
        "w-full rounded-2xl border border-border bg-card/85 px-4 py-3 shadow-xs backdrop-blur-md sm:px-6",
        className
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
          {brand}
        </div>

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-6 md:flex"
        >
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {secondaryLabel && (
            <Button variant="ghost" size="sm" onClick={onSecondaryClick}>
              {secondaryLabel}
            </Button>
          )}
          {ctaHref ? (
            <Button variant="glow" size="sm" asChild>
              <a href={ctaHref}>{ctaLabel}</a>
            </Button>
          ) : (
            <Button variant="glow" size="sm" onClick={onCtaClick}>
              {ctaLabel}
            </Button>
          )}
        </div>

        <Button
          variant="outline"
          size="icon"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="md:hidden"
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </Button>
      </div>

      {open && (
        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3 md:hidden">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
          <div className="mt-2 flex items-center gap-2">
            {secondaryLabel && (
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={onSecondaryClick}
              >
                {secondaryLabel}
              </Button>
            )}
            <Button
              variant="glow"
              size="sm"
              className="flex-1"
              onClick={onCtaClick}
            >
              {ctaLabel}
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
