import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useGalleryStore, type ResizeEdge } from '../store'
import { FRAME_COLORS, WALL, inchesToWorld, worldToInches, type PictureFrame as FrameData } from '../types'
import { getArtTexture, getUrlTexture } from '../lib/artTexture'
import {
  getBrushedMetalMap,
  getGiltOrnamentMap,
  isMetallicColor,
  mouldingDepthInches,
} from '../lib/frameMaterials'
import { BezelMoulding, SimpleMoulding, VictorianMoulding } from './FrameMoulding'

interface Props {
  frame: FrameData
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
  const mwIn = Math.max(0.25, frame.frameThickness)
  const mdIn = mouldingDepthInches(frame.frameType, mwIn)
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

  const metallic = isMetallicColor(frame.colorId) || frame.frameType === 'bezel' || frame.frameType === 'victorian'

  const frameMat = useMemo(() => {
    if (frame.frameType === 'bezel') {
      return new THREE.MeshPhysicalMaterial({
        color,
        map: getBrushedMetalMap(color),
        roughness: 0.22,
        metalness: 0.95,
        envMapIntensity: 1.7,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28,
        reflectivity: 0.9,
      })
    }
    if (frame.frameType === 'victorian') {
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: metallic ? 0.28 : 0.45,
        metalness: metallic ? 0.93 : 0.4,
        envMapIntensity: 1.5,
        clearcoat: metallic ? 0.25 : 0.05,
        clearcoatRoughness: 0.4,
      })
    }
    return new THREE.MeshStandardMaterial({
      color,
      roughness: metallic ? 0.4 : 0.55,
      metalness: metallic ? 0.55 : 0.08,
    })
  }, [color, frame.frameType, metallic])

  const ornamentMat = useMemo(() => {
    if (frame.frameType !== 'victorian') return frameMat
    return new THREE.MeshPhysicalMaterial({
      color,
      map: getGiltOrnamentMap(color),
      roughness: metallic ? 0.3 : 0.48,
      metalness: metallic ? 0.94 : 0.42,
      envMapIntensity: 1.55,
      clearcoat: metallic ? 0.3 : 0.08,
      clearcoatRoughness: 0.35,
    })
  }, [color, frame.frameType, frameMat, metallic])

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

        {/* Outer moulding — profile depends on style; width from frameThickness */}
        {frame.frameType === 'simple' && (
          <SimpleMoulding
            width={w}
            height={h}
            moulding={mw}
            depth={md}
            material={frameMat}
            circle={isCircle}
          />
        )}
        {frame.frameType === 'bezel' && (
          <BezelMoulding
            width={w}
            height={h}
            moulding={mw}
            depth={md}
            material={frameMat}
            circle={isCircle}
          />
        )}
        {frame.frameType === 'victorian' && (
          <VictorianMoulding
            width={w}
            height={h}
            moulding={mw}
            depth={md}
            material={frameMat}
            ornamentMaterial={ornamentMat}
            circle={isCircle}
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

