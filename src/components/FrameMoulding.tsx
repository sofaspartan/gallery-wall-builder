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

/**
 * Victorian profile from reference (outer → sight):
 * thin rim → wide high-relief acanthus (~half face) → quirk → bright torus →
 * dense bead band → flat sight lip
 */
const VICTORIAN_TIERS: Tier[] = [
  { o0: 0, o1: 0.05, z0: 0.42, z1: 0.62 },
  { o0: 0.05, o1: 0.54, z0: 0.38, z1: 1.0, bevel: true, ornament: true },
  { o0: 0.54, o1: 0.6, z0: 0.2, z1: 0.36 },
  { o0: 0.6, o1: 0.72, z0: 0.52, z1: 0.92, bevel: true },
  { o0: 0.72, o1: 0.9, z0: 0.28, z1: 0.5 },
  { o0: 0.9, o1: 1.0, z0: 0.22, z1: 0.4 },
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
  // Dense pearl row on the inner decorative band (ref: closely packed spheres)
  const beadR = moulding * 0.072
  const mid = (0.72 + 0.9) / 2
  const z = depth * 0.62
  const beads = useMemo(() => {
    const items: { x: number; y: number }[] = []
    const spacing = beadR * 2.15
    if (circle) {
      const r = width / 2 - moulding * mid
      const n = Math.max(24, Math.round((2 * Math.PI * r) / spacing))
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
    const pushLine = (x0: number, y0: number, x1: number, y1: number) => {
      const dx = x1 - x0
      const dy = y1 - y0
      const len = Math.hypot(dx, dy)
      const n = Math.max(3, Math.floor(len / spacing))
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
          <sphereGeometry args={[beadR, 12, 10]} />
        </mesh>
      ))}
    </group>
  )
}

/** Fan-like acanthus crest at each miter (ref: denser leaf mass across the corner) */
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
  const inset = moulding * 0.3
  const z = depth * 0.86
  const leaf = moulding * 0.28
  const corners: { pos: [number, number]; diag: number }[] = [
    { pos: [-hw + inset, hh - inset], diag: (-Math.PI * 3) / 4 },
    { pos: [hw - inset, hh - inset], diag: -Math.PI / 4 },
    { pos: [-hw + inset, -hh + inset], diag: (Math.PI * 3) / 4 },
    { pos: [hw - inset, -hh + inset], diag: Math.PI / 4 },
  ]
  return (
    <group>
      {corners.map(({ pos, diag }, i) => (
        <group key={i} position={[pos[0], pos[1], z]} rotation={[0, 0, diag]}>
          <mesh material={material} castShadow position={[0, 0, leaf * 0.05]}>
            <sphereGeometry args={[leaf * 0.7, 12, 10]} />
          </mesh>
          {[-1, -0.5, 0, 0.5, 1].map((s, k) => (
            <mesh
              key={k}
              position={[leaf * 0.55, s * leaf * 0.55, leaf * 0.12]}
              rotation={[0.25, 0, s * 0.55]}
              scale={[1.7, 0.45, 0.75]}
              material={material}
              castShadow
            >
              <sphereGeometry args={[leaf * 0.42, 10, 8]} />
            </mesh>
          ))}
          {[-0.7, 0, 0.7].map((s, k) => (
            <mesh
              key={`o${k}`}
              position={[leaf * 0.15, s * leaf * 0.75, leaf * 0.2]}
              rotation={[0.15, 0, s * 0.9]}
              scale={[1.2, 0.4, 0.65]}
              material={material}
              castShadow
            >
              <sphereGeometry args={[leaf * 0.32, 10, 8]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/** Repeating high-relief acanthus scrolls along the primary band (~0.85× moulding spacing) */
function VictorianAcanthusScrolls({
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
  const mid = (0.05 + 0.54) / 2
  const z = depth * 0.92
  const unit = moulding * 0.85
  const leafR = moulding * 0.1
  const scrolls = useMemo(() => {
    const items: { x: number; y: number; a: number }[] = []
    if (circle) {
      const r = width / 2 - moulding * mid
      const n = Math.max(14, Math.round((2 * Math.PI * r) / unit))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        items.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, a: a + Math.PI / 2 })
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
      const n = Math.max(0, Math.floor(len / unit) - 1)
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1)
        if (t < 0.16 || t > 0.84) continue
        items.push({ x: x0 + dx * t, y: y0 + dy * t, a })
      }
    }
    push(left, top, right, top, 0)
    push(right, top, right, bottom, Math.PI / 2)
    push(right, bottom, left, bottom, Math.PI)
    push(left, bottom, left, top, -Math.PI / 2)
    return items
  }, [width, height, moulding, mid, unit, circle])

  return (
    <group>
      {scrolls.map((p, i) => (
        <group key={i} position={[p.x, p.y, z]} rotation={[0, 0, p.a]}>
          {/* Central rib */}
          <mesh
            position={[0, 0, leafR * 0.15]}
            scale={[2.2, 0.35, 0.7]}
            material={material}
            castShadow
          >
            <sphereGeometry args={[leafR * 0.55, 10, 8]} />
          </mesh>
          {/* Fan leaves either side */}
          {[-1, 1].map((side) =>
            [0.35, 0.7, 1.05].map((along, k) => (
              <mesh
                key={`${side}-${k}`}
                position={[along * leafR * 0.9 - leafR * 0.9, side * leafR * (0.55 + k * 0.15), leafR * 0.25]}
                rotation={[0.4, 0, side * (0.4 + k * 0.15)]}
                scale={[1.65, 0.42, 0.8]}
                material={material}
                castShadow
              >
                <sphereGeometry args={[leafR * 0.48, 10, 8]} />
              </mesh>
            )),
          )}
        </group>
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
        const bevelSize = moulding * (tier.o1 - tier.o0) * (tier.ornament ? 0.28 : 0.16)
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
      <VictorianAcanthusScrolls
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

