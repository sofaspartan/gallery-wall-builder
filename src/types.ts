export type FrameType = 'simple' | 'bezel' | 'victorian'
export type FrameShape = 'circle' | 'square' | 'rectangle'
export type MatShape = 'circle' | 'square' | 'rectangle'
export type PlacementMode = 'snap' | 'manual'

export interface FrameColor {
  id: string
  label: string
  hex: string
  kind: 'wood' | 'solid'
}

export interface ArtPreset {
  id: string
  label: string
  /** CSS gradient or solid used for canvas fallback */
  fill: string
}

export interface PictureFrame {
  id: string
  x: number
  y: number
  width: number
  height: number
  frameType: FrameType
  shape: FrameShape
  colorId: string
  matShape: MatShape
  matColor: string
  matWidth: number
  artId: string
  /** Object URL for uploaded image, if any */
  artUrl?: string
}

export const FRAME_COLORS: FrameColor[] = [
  { id: 'oak', label: 'Oak', hex: '#c4a574', kind: 'wood' },
  { id: 'walnut', label: 'Walnut', hex: '#5c3d2e', kind: 'wood' },
  { id: 'cherry', label: 'Cherry', hex: '#8b4513', kind: 'wood' },
  { id: 'ebony', label: 'Ebony', hex: '#1a1410', kind: 'wood' },
  { id: 'white', label: 'White', hex: '#f5f2eb', kind: 'solid' },
  { id: 'black', label: 'Black', hex: '#1c1c1c', kind: 'solid' },
  { id: 'brass', label: 'Brass', hex: '#b8956c', kind: 'solid' },
  { id: 'navy', label: 'Navy', hex: '#1e3a5f', kind: 'solid' },
  { id: 'sage', label: 'Sage', hex: '#6b7f6a', kind: 'solid' },
  { id: 'terracotta', label: 'Clay', hex: '#a65d4e', kind: 'solid' },
]

export const ART_PRESETS: ArtPreset[] = [
  { id: 'haze', label: 'Haze', fill: 'linear-gradient(145deg, #d4c4a8 0%, #8a9a8b 50%, #5c6b7a 100%)' },
  { id: 'meadow', label: 'Meadow', fill: 'linear-gradient(180deg, #a8c4a0 0%, #6b8f71 40%, #3d5c45 100%)' },
  { id: 'dusk', label: 'Dusk', fill: 'linear-gradient(160deg, #e8b89a 0%, #c47a6a 45%, #3a3d5c 100%)' },
  { id: 'ink', label: 'Ink', fill: 'linear-gradient(200deg, #2a2a2a 0%, #4a5568 50%, #1a1a1a 100%)' },
  { id: 'bloom', label: 'Bloom', fill: 'linear-gradient(135deg, #f0d4c8 0%, #d4847a 40%, #7a4a5c 100%)' },
  { id: 'coast', label: 'Coast', fill: 'linear-gradient(190deg, #c8d8e0 0%, #7a9aaa 55%, #3a5a6a 100%)' },
]

export const WALL = {
  width: 10,
  height: 6.5,
  depth: 0.08,
}

/** Snap grid cell size in wall units */
export const SNAP_CELL = 0.35
export const SNAP_GAP = 0.15
