import * as React from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, MeshDistortMaterial, Sphere } from "@react-three/drei"
import type { Mesh } from "three"

import { cn } from "@/lib/utils"

interface OrbMeshProps {
  color: string
  secondaryColor: string
  distort: number
  speed: number
  wireframe: boolean
}

function OrbMesh({
  color,
  secondaryColor,
  distort,
  speed,
  wireframe,
}: OrbMeshProps) {
  const meshRef = React.useRef<Mesh>(null)

  useFrame((state, delta) => {
    if (!meshRef.current) return
    meshRef.current.rotation.y += delta * 0.25
    meshRef.current.rotation.x =
      state.pointer.y * 0.35 + Math.sin(state.clock.elapsedTime * 0.4) * 0.1
    meshRef.current.rotation.z = -state.pointer.x * 0.25
  })

  return (
    <Float speed={1.8} rotationIntensity={0.45} floatIntensity={0.75}>
      <Sphere ref={meshRef} args={[1.25, 64, 64]}>
        <MeshDistortMaterial
          color={color}
          emissive={secondaryColor}
          emissiveIntensity={0.22}
          roughness={0.18}
          metalness={0.72}
          distort={distort}
          speed={speed}
          wireframe={wireframe}
        />
      </Sphere>
    </Float>
  )
}

export interface FloatingOrb3DProps {
  className?: string
  color?: string
  secondaryColor?: string
  distort?: number
  speed?: number
  wireframe?: boolean
}

export function FloatingOrb3D({
  className,
  color = "#6366f1",
  secondaryColor = "#06b6d4",
  distort = 0.38,
  speed = 2.2,
  wireframe = false,
}: FloatingOrb3DProps) {
  return (
    <div
      data-slot="floating-orb-3d"
      className={cn(
        "relative h-72 w-full overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-card to-muted/40",
        className
      )}
    >
      <React.Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            Chargement WebGL...
          </div>
        }
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 3.8], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.7} />
          <directionalLight position={[4, 5, 4]} intensity={1.8} color="#ffffff" />
          <pointLight position={[-4, -3, -2]} intensity={1.4} color={secondaryColor} />
          <pointLight position={[3, -2, 3]} intensity={1.1} color={color} />
          <OrbMesh
            color={color}
            secondaryColor={secondaryColor}
            distort={distort}
            speed={speed}
            wireframe={wireframe}
          />
        </Canvas>
      </React.Suspense>
    </div>
  )
}
