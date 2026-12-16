import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

export interface FaqItem {
  id: string
  question: string
  answer: string
}

export interface FaqAccordionProps {
  items: FaqItem[]
  allowMultiple?: boolean
  defaultOpenIds?: string[]
  className?: string
}

export function FaqAccordion({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className,
}: FaqAccordionProps) {
  const [openIds, setOpenIds] = React.useState<string[]>(defaultOpenIds)

  function toggle(id: string) {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id)
      if (isOpen) return prev.filter((item) => item !== id)
      return allowMultiple ? [...prev, id] : [id]
    })
  }

  return (
    <div
      data-slot="faq-accordion"
      className={cn("w-full divide-y divide-border rounded-2xl border border-border bg-card", className)}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id)
        return (
          <div key={item.id} className="px-5 py-4">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(item.id)}
              className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-foreground transition-colors hover:text-brand cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                  isOpen && "rotate-180 text-brand"
                )}
              />
            </button>
            {isOpen && (
              <p className="mt-3 pr-6 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
