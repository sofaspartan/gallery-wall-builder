import { useMemo } from 'react'
import * as THREE from 'three'
import { WALL, WALL_IN, inchesToWorld } from '../types'
import { useGalleryStore } from '../store'

export function Wall() {
  const selectFrame = useGalleryStore((s) => s.selectFrame)
  const placementMode = useGalleryStore((s) => s.placementMode)

  const wallMat = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 512, 512)
    g.addColorStop(0, '#ebe4d6')
    g.addColorStop(0.5, '#e2d8c8')
    g.addColorStop(1, '#d9cfbd')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 512)
    // plaster noise
    for (let i = 0; i < 8000; i++) {
      const v = 180 + Math.random() * 40
      ctx.fillStyle = `rgba(${v},${v - 8},${v - 20},${0.04 + Math.random() * 0.06})`
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(2, 1.4)
    tex.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.92,
      metalness: 0.02,
    })
  }, [])

  return (
    <group>
      <mesh
        position={[0, 0, 0]}
        receiveShadow
        onPointerDown={(e) => {
          e.stopPropagation()
          selectFrame(null)
        }}
        material={wallMat}
      >
        <boxGeometry args={[WALL.width, WALL.height, WALL.depth]} />
      </mesh>

      {/* Soft baseboard */}
      <mesh position={[0, -WALL.height / 2 + 0.12, WALL.depth / 2 + 0.02]}>
        <boxGeometry args={[WALL.width + 0.05, 0.24, 0.06]} />
        <meshStandardMaterial color="#6b5a48" roughness={0.7} />
      </mesh>

      {/* Crown hint */}
      <mesh position={[0, WALL.height / 2 - 0.06, WALL.depth / 2 + 0.015]}>
        <boxGeometry args={[WALL.width + 0.02, 0.1, 0.04]} />
        <meshStandardMaterial color="#d4cbb8" roughness={0.8} />
      </mesh>

      {placementMode === 'snap' && <SnapGrid />}
    </group>
  )
}

function SnapGrid() {
  const snapInches = useGalleryStore((s) => s.snapInches)

  const lines = useMemo(() => {
    const pts: number[] = []
    const stepIn = Math.max(0.25, snapInches)
    const marginX = inchesToWorld(4)
    const marginY = inchesToWorld(4)
    const z = WALL.depth / 2 + 0.002
    const halfW = WALL.width / 2
    const halfH = WALL.height / 2

    // Align grid to wall center in inches
    const startXIn = -Math.floor(WALL_IN.width / 2 / stepIn) * stepIn
    const startYIn = -Math.floor(WALL_IN.height / 2 / stepIn) * stepIn

    for (let xIn = startXIn; xIn <= WALL_IN.width / 2; xIn += stepIn) {
      const x = inchesToWorld(xIn)
      if (Math.abs(x) > halfW - marginX) continue
      pts.push(x, -halfH + marginY, z, x, halfH - marginY, z)
    }
    for (let yIn = startYIn; yIn <= WALL_IN.height / 2; yIn += stepIn) {
      const y = inchesToWorld(yIn)
      if (Math.abs(y) > halfH - marginY) continue
      pts.push(-halfW + marginX, y, z, halfW - marginX, y, z)
    }
    return new Float32Array(pts)
  }, [snapInches])

  if (lines.length < 6) return null

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[lines, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#2f5d50" transparent opacity={0.14} />
    </lineSegments>
  )
}
