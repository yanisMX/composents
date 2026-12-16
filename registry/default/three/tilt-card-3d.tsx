import * as React from "react"

import { cn } from "@/lib/utils"

interface Card3DContextValue {
  isHovered: boolean
}

const Card3DContext = React.createContext<Card3DContextValue>({
  isHovered: false,
})

export interface Card3DContainerProps {
  children: React.ReactNode
  className?: string
  containerClassName?: string
  maxTilt?: number
}

export function Card3DContainer({
  children,
  className,
  containerClassName,
  maxTilt = 14,
}: Card3DContainerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [isHovered, setIsHovered] = React.useState(false)
  const [rotation, setRotation] = React.useState({ x: 0, y: 0 })

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setRotation({
      x: -py * maxTilt * 2,
      y: px * maxTilt * 2,
    })
  }

  function handleMouseLeave() {
    setIsHovered(false)
    setRotation({ x: 0, y: 0 })
  }

  return (
    <Card3DContext.Provider value={{ isHovered }}>
      <div
        className={cn("flex items-center justify-center", containerClassName)}
        style={{ perspective: "1000px" }}
      >
        <div
          ref={containerRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
            transformStyle: "preserve-3d",
          }}
          className={cn(
            "relative transition-transform duration-200 ease-out will-change-transform",
            className
          )}
        >
          {children}
        </div>
      </div>
    </Card3DContext.Provider>
  )
}

export function Card3DBody({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      style={{ transformStyle: "preserve-3d" }}
      className={cn(
        "rounded-2xl border border-border bg-card p-6 shadow-xl",
        className
      )}
    >
      {children}
    </div>
  )
}

export interface Card3DItemProps extends React.ComponentProps<"div"> {
  translateZ?: number
  translateY?: number
}

export function Card3DItem({
  children,
  className,
  translateZ = 32,
  translateY = 0,
  style,
  ...props
}: Card3DItemProps) {
  const { isHovered } = React.useContext(Card3DContext)

  return (
    <div
      style={{
        ...style,
        transform: isHovered
          ? `translate3d(0, ${translateY}px, ${translateZ}px)`
          : "translate3d(0, 0, 0)",
        transformStyle: "preserve-3d",
      }}
      className={cn(
        "transition-transform duration-200 ease-out will-change-transform",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
