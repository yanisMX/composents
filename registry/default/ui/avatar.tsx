import * as React from "react"

import { cn } from "@/lib/utils"

export interface AvatarProps extends React.ComponentProps<"span"> {
  size?: "sm" | "default" | "lg"
  status?: "online" | "offline" | "busy"
}

const SIZE_CLASSES = {
  sm: "size-8 text-xs",
  default: "size-10 text-sm",
  lg: "size-12 text-base",
}

const STATUS_CLASSES = {
  online: "bg-brand-secondary",
  offline: "bg-muted-foreground",
  busy: "bg-destructive",
}

function Avatar({
  className,
  size = "default",
  status,
  children,
  ...props
}: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-muted font-medium text-foreground select-none",
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      <span className="flex size-full items-center justify-center overflow-hidden rounded-full">
        {children}
      </span>
      {status && (
        <span
          aria-label={status}
          className={cn(
            "absolute right-0 bottom-0 block size-2.5 rounded-full ring-2 ring-background",
            STATUS_CLASSES[status]
          )}
        />
      )}
    </span>
  )
}

function AvatarImage({
  className,
  src,
  alt = "",
  onError,
  ...props
}: React.ComponentProps<"img">) {
  const [failed, setFailed] = React.useState(false)

  if (!src || failed) return null

  return (
    <img
      data-slot="avatar-image"
      src={src}
      alt={alt}
      onError={(e) => {
        setFailed(true)
        onError?.(e)
      }}
      className={cn("aspect-square size-full object-cover", className)}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-secondary text-secondary-foreground font-semibold",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "flex items-center -space-x-2.5 [&>[data-slot=avatar]]:ring-2 [&>[data-slot=avatar]]:ring-background",
        className
      )}
      {...props}
    />
  )
}

export { Avatar, AvatarImage, AvatarFallback, AvatarGroup }
