import { useMemo } from 'react'
import * as THREE from 'three'

type Tier = {
  /** Outer inset from outer moulding edge, 0–1 of moulding width */
  o0: number
  /** Inner inset from outer moulding edge, 0–1 of moulding width */
  o1: number
  /** Face height as fraction of moulding depth */
  z0: number
  z1: number
  bevel?: boolean
  ornament?: boolean
}

/** Bezel profile from reference: lip → channel → convex body → groove → sight ridge */
const BEZEL_TIERS: Tier[] = [
  { o0: 0, o1: 0.08, z0: 0.55, z1: 0.78 },
  { o0: 0.08, o1: 0.18, z0: 0.32, z1: 0.48 },
  { o0: 0.18, o1: 0.7, z0: 0.45, z1: 1.0, bevel: true },
  { o0: 0.7, o1: 0.82, z0: 0.28, z1: 0.45 },
  { o0: 0.82, o1: 1.0, z0: 0.4, z1: 0.72 },
]

/** Victorian profile: rim → acanthus mass → quirk → torus → bead channel → sight lip */
const VICTORIAN_TIERS: Tier[] = [
  { o0: 0, o1: 0.06, z0: 0.35, z1: 0.55 },
  { o0: 0.06, o1: 0.52, z0: 0.4, z1: 0.95, bevel: true, ornament: true },
  { o0: 0.52, o1: 0.58, z0: 0.22, z1: 0.38 },
  { o0: 0.58, o1: 0.72, z0: 0.48, z1: 0.88, bevel: true },
  { o0: 0.72, o1: 0.88, z0: 0.3, z1: 0.52 },
  { o0: 0.88, o1: 1.0, z0: 0.25, z1: 0.42 },
]

function makeRectRingShape(outerW: number, outerH: number, innerW: number, innerH: number) {
  const shape = new THREE.Shape()
  const hw = outerW / 2
  const hh = outerH / 2
  shape.moveTo(-hw, -hh)
  shape.lineTo(hw, -hh)
  shape.lineTo(hw, hh)
  shape.lineTo(-hw, hh)
  shape.closePath()

  const hole = new THREE.Path()
  const ihw = innerW / 2
  const ihh = innerH / 2
  // opposite winding for hole
  hole.moveTo(-ihw, -ihh)
  hole.lineTo(-ihw, ihh)
  hole.lineTo(ihw, ihh)
  hole.lineTo(ihw, -ihh)
  hole.closePath()
  shape.holes.push(hole)
  return shape
}

function makeCircleRingShape(outerR: number, innerR: number) {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  hole.absarc(0, 0, Math.max(0.001, innerR), 0, Math.PI * 2, true)
  shape.holes.push(hole)
  return shape
}

function extrudeRing(
  shape: THREE.Shape,
  depth: number,
  bevel: boolean,
  bevelSize: number,
) {
  const safeDepth = Math.max(0.001, depth)
  return new THREE.ExtrudeGeometry(shape, {
    depth: safeDepth,
    bevelEnabled: bevel && bevelSize > 0.0005,
    bevelThickness: bevel ? safeDepth * 0.22 : 0,
    bevelSize: bevel ? bevelSize : 0,
    bevelSegments: bevel ? 3 : 0,
    curveSegments: 48,
  })
}

function RectRingMesh({
  outerW,
  outerH,
  innerW,
  innerH,
  z,
  depth,
  material,
  bevel,
  bevelSize,
}: {
  outerW: number
  outerH: number
  innerW: number
  innerH: number
  z: number
  depth: number
  material: THREE.Material
  bevel?: boolean
  bevelSize?: number
}) {
  const geom = useMemo(() => {
    if (innerW >= outerW - 0.0005 || innerH >= outerH - 0.0005) return null
    const shape = makeRectRingShape(outerW, outerH, innerW, innerH)
    const g = extrudeRing(shape, depth, !!bevel, bevelSize ?? depth * 0.08)
    return g
  }, [outerW, outerH, innerW, innerH, depth, bevel, bevelSize])

  if (!geom) return null
  return (
    <mesh geometry={geom} position={[0, 0, z]} material={material} castShadow>
      {/* geometry owned by mesh; dispose on replace via R3F */}
    </mesh>
  )
}

function CircleRingMesh({
  outerR,
  innerR,
  z,
  depth,
  material,
  bevel,
  bevelSize,
}: {
  outerR: number
  innerR: number
  z: number
  depth: number
  material: THREE.Material
  bevel?: boolean
  bevelSize?: number
}) {
  const geom = useMemo(() => {
    if (innerR >= outerR - 0.0005) return null
    const shape = makeCircleRingShape(outerR, innerR)
    return extrudeRing(shape, depth, !!bevel, bevelSize ?? (outerR - innerR) * 0.12)
  }, [outerR, innerR, depth, bevel, bevelSize])

  if (!geom) return null
  return <mesh geometry={geom} position={[0, 0, z]} material={material} castShadow />
}

function tierBounds(
  width: number,
  height: number,
  moulding: number,
  tier: Tier,
  circle: boolean,
) {
  const m = moulding
  if (circle) {
    const outerR = width / 2 - m * tier.o0
    const innerR = width / 2 - m * tier.o1
    return { outerW: outerR * 2, outerH: outerR * 2, innerW: innerR * 2, innerH: innerR * 2, outerR, innerR }
  }
  return {
    outerW: width - m * tier.o0 * 2,
    outerH: height - m * tier.o0 * 2,
    innerW: width - m * tier.o1 * 2,
    innerH: height - m * tier.o1 * 2,
    outerR: 0,
    innerR: 0,
  }
}

export function SimpleMoulding({
  width,
  height,
  moulding,
  depth,
  material,
  circle,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
  circle: boolean
}) {
  if (circle) {
    return (
      <CircleRingMesh
        outerR={width / 2}
        innerR={Math.max(0.01, width / 2 - moulding)}
        z={0}
        depth={depth}
        material={material}
        bevel={false}
      />
    )
  }
  return (
    <RectRingMesh
      outerW={width}
      outerH={height}
      innerW={Math.max(0.02, width - moulding * 2)}
      innerH={Math.max(0.02, height - moulding * 2)}
      z={0}
      depth={depth}
      material={material}
    />
  )
}

export function BezelMoulding({
  width,
  height,
  moulding,
  depth,
  material,
  circle,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
  circle: boolean
}) {
  return (
    <group>
      {BEZEL_TIERS.map((tier, i) => {
        const b = tierBounds(width, height, moulding, tier, circle)
        const tierDepth = Math.max(0.002, depth * (tier.z1 - tier.z0))
        const z = depth * tier.z0
        const bevelSize = moulding * (tier.o1 - tier.o0) * 0.22
        if (circle) {
          return (
            <CircleRingMesh
              key={i}
              outerR={b.outerR}
              innerR={b.innerR}
              z={z}
              depth={tierDepth}
              material={material}
              bevel={tier.bevel}
              bevelSize={bevelSize}
            />
          )
        }
        return (
          <RectRingMesh
            key={i}
            outerW={b.outerW}
            outerH={b.outerH}
            innerW={b.innerW}
            innerH={b.innerH}
            z={z}
            depth={tierDepth}
            material={material}
            bevel={tier.bevel}
            bevelSize={bevelSize}
          />
        )
      })}
    </group>
  )
}

function VictorianBeads({
  width,
  height,
  moulding,
  depth,
  material,
  circle,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
  circle: boolean
}) {
  const beadR = moulding * 0.055
  const mid = (0.72 + 0.88) / 2
  const z = depth * 0.55
  const beads = useMemo(() => {
    const items: { x: number; y: number }[] = []
    if (circle) {
      const r = width / 2 - moulding * mid
      const n = Math.max(16, Math.round((2 * Math.PI * r) / (beadR * 2.6)))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        items.push({ x: Math.cos(a) * r, y: Math.sin(a) * r })
      }
      return items
    }
    const inset = moulding * mid
    const left = -width / 2 + inset
    const right = width / 2 - inset
    const bottom = -height / 2 + inset
    const top = height / 2 - inset
    const spacing = beadR * 2.55
    const pushLine = (x0: number, y0: number, x1: number, y1: number) => {
      const dx = x1 - x0
      const dy = y1 - y0
      const len = Math.hypot(dx, dy)
      const n = Math.max(2, Math.floor(len / spacing))
      for (let i = 1; i < n; i++) {
        const t = i / n
        items.push({ x: x0 + dx * t, y: y0 + dy * t })
      }
    }
    pushLine(left, top, right, top)
    pushLine(right, top, right, bottom)
    pushLine(right, bottom, left, bottom)
    pushLine(left, bottom, left, top)
    return items
  }, [width, height, moulding, mid, beadR, circle])

  return (
    <group>
      {beads.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, z]} material={material} castShadow>
          <sphereGeometry args={[beadR, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

function VictorianCornerCrests({
  width,
  height,
  moulding,
  depth,
  material,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
}) {
  const hw = width / 2
  const hh = height / 2
  const inset = moulding * 0.28
  const z = depth * 0.78
  const leaf = moulding * 0.22
  const corners: [number, number][] = [
    [-hw + inset, hh - inset],
    [hw - inset, hh - inset],
    [-hw + inset, -hh + inset],
    [hw - inset, -hh + inset],
  ]
  return (
    <group>
      {corners.map(([x, y], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh material={material} castShadow>
            <sphereGeometry args={[leaf * 0.85, 12, 10]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => {
            const a = (k / 5) * Math.PI * 2 + i * 0.2
            return (
              <mesh
                key={k}
                position={[Math.cos(a) * leaf * 0.7, Math.sin(a) * leaf * 0.7, leaf * 0.15]}
                rotation={[0, 0, a]}
                scale={[1.4, 0.55, 0.7]}
                material={material}
                castShadow
              >
                <sphereGeometry args={[leaf * 0.45, 10, 8]} />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

function VictorianLeafPips({
  width,
  height,
  moulding,
  depth,
  material,
  circle,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
  circle: boolean
}) {
  const mid = (0.06 + 0.52) / 2
  const z = depth * 0.88
  const pipR = moulding * 0.07
  const pips = useMemo(() => {
    const items: { x: number; y: number; a: number }[] = []
    const spacing = moulding * 0.9
    if (circle) {
      const r = width / 2 - moulding * mid
      const n = Math.max(12, Math.round((2 * Math.PI * r) / spacing))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        items.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, a })
      }
      return items
    }
    const inset = moulding * mid
    const left = -width / 2 + inset
    const right = width / 2 - inset
    const bottom = -height / 2 + inset
    const top = height / 2 - inset
    const push = (x0: number, y0: number, x1: number, y1: number, a: number) => {
      const dx = x1 - x0
      const dy = y1 - y0
      const len = Math.hypot(dx, dy)
      const n = Math.max(0, Math.floor(len / spacing) - 1)
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1)
        if (t < 0.14 || t > 0.86) continue
        items.push({ x: x0 + dx * t, y: y0 + dy * t, a })
      }
    }
    push(left, top, right, top, 0)
    push(right, top, right, bottom, Math.PI / 2)
    push(right, bottom, left, bottom, Math.PI)
    push(left, bottom, left, top, -Math.PI / 2)
    return items
  }, [width, height, moulding, mid, circle])

  return (
    <group>
      {pips.map((p, i) => (
        <mesh
          key={i}
          position={[p.x, p.y, z]}
          rotation={[0.35, 0, p.a]}
          scale={[1.55, 0.65, 0.9]}
          material={material}
          castShadow
        >
          <sphereGeometry args={[pipR, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

export function VictorianMoulding({
  width,
  height,
  moulding,
  depth,
  material,
  ornamentMaterial,
  circle,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
  ornamentMaterial: THREE.Material
  circle: boolean
}) {
  return (
    <group>
      {VICTORIAN_TIERS.map((tier, i) => {
        const b = tierBounds(width, height, moulding, tier, circle)
        const tierDepth = Math.max(0.002, depth * (tier.z1 - tier.z0))
        const z = depth * tier.z0
        const bevelSize = moulding * (tier.o1 - tier.o0) * 0.18
        const mat = tier.ornament ? ornamentMaterial : material
        if (circle) {
          return (
            <CircleRingMesh
              key={i}
              outerR={b.outerR}
              innerR={b.innerR}
              z={z}
              depth={tierDepth}
              material={mat}
              bevel={tier.bevel}
              bevelSize={bevelSize}
            />
          )
        }
        return (
          <RectRingMesh
            key={i}
            outerW={b.outerW}
            outerH={b.outerH}
            innerW={b.innerW}
            innerH={b.innerH}
            z={z}
            depth={tierDepth}
            material={mat}
            bevel={tier.bevel}
            bevelSize={bevelSize}
          />
        )
      })}
      <VictorianBeads
        width={width}
        height={height}
        moulding={moulding}
        depth={depth}
        material={material}
        circle={circle}
      />
      <VictorianLeafPips
        width={width}
        height={height}
        moulding={moulding}
        depth={depth}
        material={ornamentMaterial}
        circle={circle}
      />
      {!circle && (
        <VictorianCornerCrests
          width={width}
          height={height}
          moulding={moulding}
          depth={depth}
          material={ornamentMaterial}
        />
      )}
    </group>
  )
}

