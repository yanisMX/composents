import { Star } from "lucide-react"

import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export interface TestimonialItem {
  id: string
  quote: string
  author: string
  role: string
  initials: string
  avatarUrl?: string
  rating?: number
  featured?: boolean
}

export interface TestimonialsGridProps {
  items: TestimonialItem[]
  className?: string
}

export function TestimonialsGrid({ items, className }: TestimonialsGridProps) {
  return (
    <div
      data-slot="testimonials-grid"
      className={cn("grid w-full grid-cols-1 gap-4 md:grid-cols-3", className)}
    >
      {items.map((item) => (
        <figure
          key={item.id}
          className={cn(
            "flex flex-col justify-between rounded-2xl border p-6 transition-all",
            item.featured
              ? "border-brand/50 bg-card shadow-[0_14px_40px_-20px_var(--brand)]"
              : "border-border bg-card/80"
          )}
        >
          <div>
            {item.rating !== undefined && (
              <div
                className="mb-3 flex items-center gap-0.5 text-brand"
                aria-label={`${item.rating} sur 5`}
              >
                {Array.from({ length: item.rating }).map((_, idx) => (
                  <Star key={idx} className="size-3.5 fill-current" />
                ))}
              </div>
            )}
            <blockquote className="text-sm leading-relaxed text-card-foreground">
              &ldquo;{item.quote}&rdquo;
            </blockquote>
          </div>

          <figcaption className="mt-6 flex items-center gap-3 border-t border-border/70 pt-4">
            <Avatar size="sm">
              {item.avatarUrl && (
                <AvatarImage src={item.avatarUrl} alt={item.author} />
              )}
              <AvatarFallback>{item.initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-foreground">
                {item.author}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {item.role}
              </div>
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
