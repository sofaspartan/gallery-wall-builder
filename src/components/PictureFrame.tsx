import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useGalleryStore, type ResizeEdge } from '../store'
import { FRAME_COLORS, WALL, inchesToWorld, worldToInches, type PictureFrame as FrameData } from '../types'
import { getArtTexture, getUrlTexture } from '../lib/artTexture'

interface Props {
  frame: FrameData
}

/** Moulding depth in inches */
function mouldingDepthIn(type: FrameData['frameType']) {
  if (type === 'simple') return 0.5
  if (type === 'bezel') return 0.85
  return 1.1
}

/** Moulding face width in inches */
function mouldingWidthIn(type: FrameData['frameType']) {
  if (type === 'simple') return 0.75
  if (type === 'bezel') return 1.2
  return 1.7
}

export function PictureFrameMesh({ frame }: Props) {
  const group = useRef<THREE.Group>(null)
  const { camera, gl } = useThree()
  const selectedId = useGalleryStore((s) => s.selectedId)
  const selectFrame = useGalleryStore((s) => s.selectFrame)
  const moveFrame = useGalleryStore((s) => s.moveFrame)
  const resizeFrame = useGalleryStore((s) => s.resizeFrame)
  const setDragging = useGalleryStore((s) => s.setDragging)
  const isSelected = selectedId === frame.id

  const color = FRAME_COLORS.find((c) => c.id === frame.colorId)?.hex ?? '#5c3d2e'
  const mwIn = mouldingWidthIn(frame.frameType)
  const mdIn = mouldingDepthIn(frame.frameType)
  const mw = inchesToWorld(mwIn)
  const md = inchesToWorld(mdIn)
  const w = inchesToWorld(frame.width)
  const h = inchesToWorld(frame.height)
  const matInset = inchesToWorld(frame.matWidth)
  const z = WALL.depth / 2 + 0.01
  const px = inchesToWorld(frame.x)
  const py = inchesToWorld(frame.y)

  const artTexture = useMemo(() => {
    if (frame.artUrl) return getUrlTexture(frame.artUrl)
    return getArtTexture(frame.artId)
  }, [frame.artId, frame.artUrl])

  const isCircle = frame.shape === 'circle'
  // Mat shape only controls the picture opening; circle frames always use a circle cutout.
  const effectiveMatShape = isCircle ? 'circle' : frame.matShape
  const innerW = Math.max(inchesToWorld(1), w - mw * 2)
  const innerH = Math.max(inchesToWorld(1), h - mw * 2)
  const minOpening = inchesToWorld(0.75)

  // Opening size from mat border inset; square/circle openings letterbox inside rect frames.
  let picW: number
  let picH: number
  let picR: number
  if (effectiveMatShape === 'circle') {
    const diameter = Math.max(minOpening, Math.min(innerW, innerH) - matInset * 2)
    picW = diameter
    picH = diameter
    picR = diameter / 2
  } else if (effectiveMatShape === 'square') {
    const side = Math.max(minOpening, Math.min(innerW, innerH) - matInset * 2)
    picW = side
    picH = side
    picR = side / 2
  } else {
    picW = Math.max(minOpening, innerW - matInset * 2)
    picH = Math.max(minOpening, innerH - matInset * 2)
    picR = Math.min(picW, picH) / 2
  }

  const openingIsCircle = effectiveMatShape === 'circle'
  // Slightly oversized so the board tucks under the moulding (no wall seam at the lip)
  const matBoardPad = inchesToWorld(0.08)
  const matBoardW = innerW + matBoardPad * 2
  const matBoardH = innerH + matBoardPad * 2
  const matBoardR = innerW / 2 + matBoardPad

  const modeRef = useRef<'idle' | 'drag' | 'resize'>('idle')
  const edgeRef = useRef<ResizeEdge | null>(null)
  const frameIdRef = useRef(frame.id)
  useEffect(() => {
    frameIdRef.current = frame.id
  }, [frame.id])

  const projectToWallInches = (clientX: number, clientY: number) => {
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
    return { x: worldToInches(hit.x), y: worldToInches(hit.y) }
  }

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (modeRef.current === 'idle') return
      const hit = projectToWallInches(e.clientX, e.clientY)
      if (!hit) return
      if (modeRef.current === 'drag') {
        moveFrame(frameIdRef.current, hit.x, hit.y)
      } else if (modeRef.current === 'resize' && edgeRef.current) {
        resizeFrame(frameIdRef.current, edgeRef.current, hit.x, hit.y)
      }
    }
    const onUp = () => {
      if (modeRef.current === 'idle') return
      modeRef.current = 'idle'
      edgeRef.current = null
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
  }, [camera, gl, moveFrame, resizeFrame, setDragging])

  const beginDrag = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectFrame(frame.id)
    modeRef.current = 'drag'
    setDragging(true)
    gl.domElement.style.touchAction = 'none'
  }

  const beginResize = (edge: ResizeEdge) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    selectFrame(frame.id)
    modeRef.current = 'resize'
    edgeRef.current = edge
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

  const handleVisualR = inchesToWorld(0.65)
  const handleHitR = inchesToWorld(1.15)
  const handleOutset = inchesToWorld(0.9)
  const handleDepth = md + inchesToWorld(0.35)

  return (
    <group ref={group} position={[px, py, z]}>
      {/* Drag target — separate from resize handles so picks don't fight */}
      <group onPointerDown={beginDrag}>
        {/* Selection halo */}
        {isSelected && (
          <mesh position={[0, 0, -0.005]}>
            {isCircle ? (
              <ringGeometry
                args={[
                  Math.max(w, h) / 2 + inchesToWorld(0.5),
                  Math.max(w, h) / 2 + inchesToWorld(1),
                  64,
                ]}
              />
            ) : (
              <planeGeometry args={[w + inchesToWorld(1.5), h + inchesToWorld(1.5)]} />
            )}
            <meshBasicMaterial color="#2f5d50" transparent opacity={0.35} />
          </mesh>
        )}

        {/* Outer moulding */}
        {isCircle ? (
          <CircleFrame
            outerR={w / 2}
            innerR={innerW / 2}
            depth={md}
            material={frameMat}
            victorian={frame.frameType === 'victorian'}
            bezel={frame.frameType === 'bezel'}
          />
        ) : (
          <RectFrame
            width={w}
            height={h}
            moulding={mw}
            depth={md}
            material={frameMat}
            victorian={frame.frameType === 'victorian'}
            bezel={frame.frameType === 'bezel'}
          />
        )}

        {/* Mat board — always fills the frame opening; cutout shape is the artwork */}
        <mesh
          key={`mat-${isCircle ? 'circle' : 'rect'}`}
          position={[0, 0, md * 0.35]}
          material={matMaterial}
        >
          {isCircle ? (
            <circleGeometry args={[matBoardR, 48]} />
          ) : (
            <planeGeometry args={[matBoardW, matBoardH]} />
          )}
        </mesh>

        {/* Artwork — opening follows mat shape (square letterboxes in a rect frame) */}
        <mesh key={`art-${effectiveMatShape}-${picW.toFixed(4)}-${picH.toFixed(4)}`} position={[0, 0, md * 0.45]}>
          {openingIsCircle ? (
            <circleGeometry args={[picR, 48]} />
          ) : (
            <planeGeometry args={[picW, picH]} />
          )}
          <meshStandardMaterial map={artTexture} roughness={0.85} metalness={0} />
        </mesh>

        {/* Glass glint — matches artwork opening */}
        <mesh key={`glass-${effectiveMatShape}`} position={[0, 0, md * 0.5]}>
          {openingIsCircle ? (
            <circleGeometry args={[picR, 48]} />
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

      {/* Side resize handles — outside drag group, outset past the frame edge */}
      {isSelected && (
        <group>
          {(
            [
              ['e', w / 2 + handleOutset, 0, 'ew-resize'],
              ['w', -(w / 2 + handleOutset), 0, 'ew-resize'],
              ['n', 0, h / 2 + handleOutset, 'ns-resize'],
              ['s', 0, -(h / 2 + handleOutset), 'ns-resize'],
            ] as [ResizeEdge, number, number, string][]
          ).map(([edge, hx, hy, cursor]) => (
            <group key={edge} position={[hx, hy, handleDepth]}>
              {/* Larger invisible hit target for touch / imprecise clicks */}
              <mesh
                onPointerDown={beginResize(edge)}
                onPointerOver={(e) => {
                  e.stopPropagation()
                  document.body.style.cursor = cursor
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto'
                }}
              >
                <sphereGeometry args={[handleHitR, 12, 10]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh raycast={() => null}>
                <sphereGeometry args={[handleVisualR, 16, 12]} />
                <meshStandardMaterial
                  color="#c4a06a"
                  emissive="#8a6a3a"
                  emissiveIntensity={0.25}
                  roughness={0.4}
                  metalness={0.35}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}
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
      {
        pos: [-hw + m + inner / 2, 0, depth * 0.65],
        args: [inner, height - m * 2 - inner * 2, depth * 0.5],
      },
      {
        pos: [hw - m - inner / 2, 0, depth * 0.65],
        args: [inner, height - m * 2 - inner * 2, depth * 0.5],
      },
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
            {
              depth,
              bevelEnabled: bezel || victorian,
              bevelThickness: depth * 0.25,
              bevelSize: (outerR - innerR) * 0.15,
              bevelSegments: 2,
              curveSegments: 48,
            },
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
