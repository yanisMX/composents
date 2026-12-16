import * as React from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, OrbitControls, Sparkles } from "@react-three/drei"
import type { Group } from "three"

import { cn } from "@/lib/utils"

function SculptedGeometry({
  accentColor,
  wireframeColor,
}: {
  accentColor: string
  wireframeColor: string
}) {
  const groupRef = React.useRef<Group>(null)

  useFrame((_, delta) => {
    if (!groupRef.current) return
    groupRef.current.rotation.y += delta * 0.32
    groupRef.current.rotation.x += delta * 0.12
  })

  return (
    <Float speed={1.6} rotationIntensity={0.35} floatIntensity={0.5}>
      <group ref={groupRef}>
        <mesh>
          <torusKnotGeometry args={[0.92, 0.28, 140, 24]} />
          <meshStandardMaterial
            color={accentColor}
            roughness={0.22}
            metalness={0.82}
          />
        </mesh>
        <mesh scale={1.03}>
          <torusKnotGeometry args={[0.92, 0.28, 64, 12]} />
          <meshBasicMaterial
            color={wireframeColor}
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>
      </group>
    </Float>
  )
}

export interface InteractiveScene3DProps {
  className?: string
  accentColor?: string
  wireframeColor?: string
  enableZoom?: boolean
}

export function InteractiveScene3D({
  className,
  accentColor = "#6366f1",
  wireframeColor = "#22d3ee",
  enableZoom = false,
}: InteractiveScene3DProps) {
  return (
    <div
      data-slot="interactive-scene-3d"
      className={cn(
        "relative h-80 w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-background to-muted/40",
        className
      )}
    >
      <React.Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            Initialisation de la scène 3D...
          </div>
        }
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 4.4], fov: 42 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.65} />
          <directionalLight position={[5, 5, 5]} intensity={1.9} />
          <pointLight position={[-5, -3, 2]} intensity={1.4} color={wireframeColor} />
          <SculptedGeometry
            accentColor={accentColor}
            wireframeColor={wireframeColor}
          />
          <Sparkles
            count={45}
            scale={5.5}
            size={2}
            speed={0.35}
            color={wireframeColor}
          />
          <OrbitControls
            enablePan={false}
            enableZoom={enableZoom}
            autoRotate
            autoRotateSpeed={0.6}
          />
        </Canvas>
      </React.Suspense>
      <div className="pointer-events-none absolute right-3 bottom-3 rounded-full border border-border/80 bg-background/70 px-2.5 py-1 text-[11px] text-muted-foreground backdrop-blur-md">
        Glisser pour pivoter
      </div>
    </div>
  )
}
