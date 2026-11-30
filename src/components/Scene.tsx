import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { Wall } from './Wall'
import { PictureFrameMesh } from './PictureFrame'
import { useGalleryStore } from '../store'

function Gallery() {
  const frames = useGalleryStore((s) => s.frames)
  return (
    <>
      <Wall />
      {frames.map((f) => (
        <PictureFrameMesh key={f.id} frame={f} />
      ))}
    </>
  )
}

export function Scene() {
  const isDragging = useGalleryStore((s) => s.isDragging)
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 900px)').matches : true,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)')
    const onChange = () => setWide(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const prevent = (e: TouchEvent) => {
      if (isDragging) e.preventDefault()
    }
    document.addEventListener('touchmove', prevent, { passive: false })
    return () => document.removeEventListener('touchmove', prevent)
  }, [isDragging])

  return (
    <div className="scene-wrap">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.15, 8.2], fov: 38, near: 0.1, far: 40 }}
        gl={{ antialias: true, alpha: true }}
        onPointerMissed={() => useGalleryStore.getState().selectFrame(null)}
      >
        <ambientLight intensity={0.48} />
        <directionalLight
          castShadow
          position={[3.5, 4.5, 6]}
          intensity={1.45}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-far={20}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <directionalLight position={[-4, 2, 3]} intensity={0.4} color="#fff2e0" />
        <directionalLight position={[0, 1.2, 7]} intensity={0.55} color="#ffffff" />
        <Suspense fallback={null}>
          <Gallery />
          <ContactShadows
            position={[0, -3.15, 0]}
            opacity={0.35}
            scale={14}
            blur={2.5}
            far={6}
          />
          <Environment preset="studio" environmentIntensity={0.85} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom
          enableRotate={wide && !isDragging}
          minDistance={4.5}
          maxDistance={12}
          minPolarAngle={Math.PI / 2.6}
          maxPolarAngle={Math.PI / 1.85}
          minAzimuthAngle={-0.55}
          maxAzimuthAngle={0.55}
          target={[0, 0.1, 0]}
        />
      </Canvas>
    </div>
  )
}
