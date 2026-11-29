import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useGalleryStore } from '../store'
import { FRAME_COLORS, WALL, type PictureFrame as FrameData } from '../types'
import { getArtTexture, getUrlTexture } from '../lib/artTexture'

interface Props {
  frame: FrameData
}

function mouldingDepth(type: FrameData['frameType']) {
  if (type === 'simple') return 0.04
  if (type === 'bezel') return 0.07
  return 0.09
}

function mouldingWidth(type: FrameData['frameType']) {
  if (type === 'simple') return 0.06
  if (type === 'bezel') return 0.1
  return 0.14
}

export function PictureFrameMesh({ frame }: Props) {
  const group = useRef<THREE.Group>(null)
  const { camera, gl } = useThree()
  const selectedId = useGalleryStore((s) => s.selectedId)
  const selectFrame = useGalleryStore((s) => s.selectFrame)
  const moveFrame = useGalleryStore((s) => s.moveFrame)
  const setDragging = useGalleryStore((s) => s.setDragging)
  const isSelected = selectedId === frame.id

  const color = FRAME_COLORS.find((c) => c.id === frame.colorId)?.hex ?? '#5c3d2e'
  const mw = mouldingWidth(frame.frameType)
  const md = mouldingDepth(frame.frameType)
  const z = WALL.depth / 2 + 0.01

  const artTexture = useMemo(() => {
    if (frame.artUrl) return getUrlTexture(frame.artUrl)
    return getArtTexture(frame.artId)
  }, [frame.artId, frame.artUrl])

  const isCircle = frame.shape === 'circle'
  const innerW = Math.max(0.2, frame.width - mw * 2)
  const innerH = Math.max(0.2, frame.height - mw * 2)
  const matInset = frame.matWidth
  const picW = Math.max(0.12, innerW - matInset * 2)
  const picH = Math.max(0.12, innerH - matInset * 2)

  const dragging = useRef(false)
  const frameIdRef = useRef(frame.id)
  frameIdRef.current = frame.id

  const projectToWall = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    const raycaster = new THREE.Raycaster()
    raycaster.setFromCamera(ndc, camera)
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -z)
    const hit = new THREE.Vector3()
    if (!raycaster.ray.intersectPlane(plane, hit)) return null
    return hit
  }

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return
      const hit = projectToWall(e.clientX, e.clientY)
      if (hit) moveFrame(frameIdRef.current, hit.x, hit.y)
    }
    const onUp = () => {
      if (!dragging.current) return
      dragging.current = false
      setDragging(false)
      gl.domElement.style.touchAction = 'auto'
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    // projectToWall closes over camera/size; rebind when those change
  }, [camera, gl, moveFrame, setDragging])

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectFrame(frame.id)
    dragging.current = true
    setDragging(true)
    gl.domElement.style.touchAction = 'none'
  }

  const frameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: frame.colorId === 'brass' ? 0.35 : 0.55,
        metalness: frame.colorId === 'brass' ? 0.65 : 0.08,
      }),
    [color, frame.colorId],
  )

  const matMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: frame.matColor, roughness: 0.9 }),
    [frame.matColor],
  )

  return (
    <group ref={group} position={[frame.x, frame.y, z]} onPointerDown={onPointerDown}>
      {/* Selection halo */}
      {isSelected && (
        <mesh position={[0, 0, -0.005]}>
          {isCircle ? (
            <ringGeometry args={[Math.max(frame.width, frame.height) / 2 + 0.04, Math.max(frame.width, frame.height) / 2 + 0.08, 64]} />
          ) : (
            <planeGeometry args={[frame.width + 0.12, frame.height + 0.12]} />
          )}
          <meshBasicMaterial color="#2f5d50" transparent opacity={0.35} />
        </mesh>
      )}

      {/* Outer moulding */}
      {isCircle ? (
        <CircleFrame
          outerR={frame.width / 2}
          innerR={innerW / 2}
          depth={md}
          material={frameMat}
          victorian={frame.frameType === 'victorian'}
          bezel={frame.frameType === 'bezel'}
        />
      ) : (
        <RectFrame
          width={frame.width}
          height={frame.height}
          moulding={mw}
          depth={md}
          material={frameMat}
          victorian={frame.frameType === 'victorian'}
          bezel={frame.frameType === 'bezel'}
        />
      )}

      {/* Mat */}
      <mesh position={[0, 0, md * 0.35]} material={matMaterial}>
        {frame.matShape === 'circle' || isCircle ? (
          <circleGeometry args={[innerW / 2, 48]} />
        ) : (
          <planeGeometry args={[innerW, innerH]} />
        )}
      </mesh>

      {/* Artwork */}
      <mesh position={[0, 0, md * 0.45]}>
        {isCircle || frame.matShape === 'circle' ? (
          <circleGeometry args={[picW / 2, 48]} />
        ) : (
          <planeGeometry args={[picW, picH]} />
        )}
        <meshStandardMaterial map={artTexture} roughness={0.85} metalness={0} />
      </mesh>

      {/* Glass glint */}
      <mesh position={[0, 0, md * 0.5]}>
        {isCircle ? (
          <circleGeometry args={[picW / 2, 48]} />
        ) : (
          <planeGeometry args={[picW, picH]} />
        )}
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.06}
          roughness={0.1}
          metalness={0.2}
        />
      </mesh>
    </group>
  )
}

function RectFrame({
  width,
  height,
  moulding,
  depth,
  material,
  victorian,
  bezel,
}: {
  width: number
  height: number
  moulding: number
  depth: number
  material: THREE.Material
  victorian: boolean
  bezel: boolean
}) {
  const hw = width / 2
  const hh = height / 2
  const m = moulding
  const parts: { pos: [number, number, number]; args: [number, number, number] }[] = [
    { pos: [0, hh - m / 2, depth / 2], args: [width, m, depth] },
    { pos: [0, -hh + m / 2, depth / 2], args: [width, m, depth] },
    { pos: [-hw + m / 2, 0, depth / 2], args: [m, height - m * 2, depth] },
    { pos: [hw - m / 2, 0, depth / 2], args: [m, height - m * 2, depth] },
  ]

  if (bezel) {
    const inner = m * 0.45
    parts.push(
      { pos: [0, hh - m - inner / 2, depth * 0.65], args: [width - m * 2, inner, depth * 0.5] },
      { pos: [0, -hh + m + inner / 2, depth * 0.65], args: [width - m * 2, inner, depth * 0.5] },
      { pos: [-hw + m + inner / 2, 0, depth * 0.65], args: [inner, height - m * 2 - inner * 2, depth * 0.5] },
      { pos: [hw - m - inner / 2, 0, depth * 0.65], args: [inner, height - m * 2 - inner * 2, depth * 0.5] },
    )
  }

  return (
    <group>
      {parts.map((p, i) => (
        <mesh key={i} position={p.pos} material={material} castShadow>
          <boxGeometry args={p.args} />
        </mesh>
      ))}
      {victorian &&
        [
          [-hw + m * 0.6, hh - m * 0.6],
          [hw - m * 0.6, hh - m * 0.6],
          [-hw + m * 0.6, -hh + m * 0.6],
          [hw - m * 0.6, -hh + m * 0.6],
        ].map(([x, y], i) => (
          <mesh key={`c${i}`} position={[x, y, depth * 0.85]} material={material} castShadow>
            <sphereGeometry args={[m * 0.55, 16, 12]} />
          </mesh>
        ))}
      {victorian && (
        <>
          <mesh position={[0, hh - m * 0.35, depth * 0.9]} material={material}>
            <boxGeometry args={[width * 0.35, m * 0.35, depth * 0.4]} />
          </mesh>
          <mesh position={[0, -hh + m * 0.35, depth * 0.9]} material={material}>
            <boxGeometry args={[width * 0.35, m * 0.35, depth * 0.4]} />
          </mesh>
        </>
      )}
    </group>
  )
}

function CircleFrame({
  outerR,
  innerR,
  depth,
  material,
  victorian,
  bezel,
}: {
  outerR: number
  innerR: number
  depth: number
  material: THREE.Material
  victorian: boolean
  bezel: boolean
}) {
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    s.absarc(0, 0, outerR, 0, Math.PI * 2, false)
    const hole = new THREE.Path()
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true)
    s.holes.push(hole)
    return s
  }, [outerR, innerR])

  return (
    <group>
      <mesh position={[0, 0, depth / 2]} material={material} castShadow>
        <extrudeGeometry
          args={[
            shape,
            { depth, bevelEnabled: bezel || victorian, bevelThickness: depth * 0.25, bevelSize: (outerR - innerR) * 0.15, bevelSegments: 2, curveSegments: 48 },
          ]}
        />
      </mesh>
      {victorian &&
        Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2
          const r = (outerR + innerR) / 2
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * r, Math.sin(a) * r, depth * 0.95]}
              material={material}
              castShadow
            >
              <sphereGeometry args={[(outerR - innerR) * 0.35, 12, 10]} />
            </mesh>
          )
        })}
    </group>
  )
}
