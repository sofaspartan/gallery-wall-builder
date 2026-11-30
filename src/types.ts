export type FrameType = 'simple' | 'bezel' | 'victorian'
export type FrameShape = 'circle' | 'square' | 'rectangle'
export type MatShape = 'circle' | 'square' | 'rectangle'
export type PlacementMode = 'snap' | 'manual'

/** Scene units: 1 unit = 12 inches (1 foot) */
export const UNIT_INCHES = 12

export function inchesToWorld(inches: number) {
  return inches / UNIT_INCHES
}

export function worldToInches(world: number) {
  return world * UNIT_INCHES
}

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

export interface SizePreset {
  id: string
  label: string
  width: number
  height: number
  /** Prefer for circle / square shape pickers */
  square?: boolean
}

export interface PictureFrame {
  id: string
  /** Center X on wall, inches */
  x: number
  /** Center Y on wall, inches */
  y: number
  /** Outer width in inches */
  width: number
  /** Outer height in inches */
  height: number
  frameType: FrameType
  shape: FrameShape
  colorId: string
  matShape: MatShape
  matColor: string
  /** Mat border width in inches */
  matWidth: number
  /** Moulding face width in inches (variable thickness) */
  frameThickness: number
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
  { id: 'champagne', label: 'Champagne', hex: '#d4c4ae', kind: 'solid' },
  { id: 'silver', label: 'Silver', hex: '#c5cbd3', kind: 'solid' },
  { id: 'gilt', label: 'Gilt', hex: '#c9a24a', kind: 'solid' },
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

/** Common US print / frame outer sizes (inches) */
export const STANDARD_FRAME_SIZES: SizePreset[] = [
  { id: '4x6', label: '4×6', width: 4, height: 6 },
  { id: '5x7', label: '5×7', width: 5, height: 7 },
  { id: '8x8', label: '8×8', width: 8, height: 8, square: true },
  { id: '8x10', label: '8×10', width: 8, height: 10 },
  { id: '8.5x11', label: '8.5×11', width: 8.5, height: 11 },
  { id: '11x14', label: '11×14', width: 11, height: 14 },
  { id: '12x12', label: '12×12', width: 12, height: 12, square: true },
  { id: '16x16', label: '16×16', width: 16, height: 16, square: true },
  { id: '16x20', label: '16×20', width: 16, height: 20 },
  { id: '18x24', label: '18×24', width: 18, height: 24 },
  { id: '20x20', label: '20×20', width: 20, height: 20, square: true },
  { id: '20x24', label: '20×24', width: 20, height: 24 },
  { id: '24x24', label: '24×24', width: 24, height: 24, square: true },
  { id: '24x36', label: '24×36', width: 24, height: 36 },
  { id: '30x40', label: '30×40', width: 30, height: 40 },
]

/** Common mat border widths (inches) */
export const STANDARD_MAT_BORDERS: { id: string; label: string; inches: number }[] = [
  { id: '0.5', label: '½″', inches: 0.5 },
  { id: '1', label: '1″', inches: 1 },
  { id: '1.5', label: '1½″', inches: 1.5 },
  { id: '2', label: '2″', inches: 2 },
  { id: '2.5', label: '2½″', inches: 2.5 },
  { id: '3', label: '3″', inches: 3 },
  { id: '4', label: '4″', inches: 4 },
]

/** Common moulding face widths / frame thickness (inches) */
export const STANDARD_FRAME_THICKNESSES: { id: string; label: string; inches: number }[] = [
  { id: '0.5', label: '½″', inches: 0.5 },
  { id: '0.75', label: '¾″', inches: 0.75 },
  { id: '1', label: '1″', inches: 1 },
  { id: '1.25', label: '1¼″', inches: 1.25 },
  { id: '1.5', label: '1½″', inches: 1.5 },
  { id: '2', label: '2″', inches: 2 },
  { id: '2.5', label: '2½″', inches: 2.5 },
  { id: '3', label: '3″', inches: 3 },
]

export const MIN_THICKNESS_IN = 0.25
export const MAX_THICKNESS_IN = 4
export const DEFAULT_THICKNESS_IN = 1.25

/** Preset snap grid steps in inches */
export const SNAP_GRID_PRESETS = [0.25, 0.5, 1, 2, 3, 6] as const

export const DEFAULT_SNAP_INCHES = 1

/** Wall size in inches (10 ft × 6.5 ft) */
export const WALL_IN = {
  width: 120,
  height: 78,
  depth: 1,
}

/** Wall size in scene units */
export const WALL = {
  width: inchesToWorld(WALL_IN.width),
  height: inchesToWorld(WALL_IN.height),
  depth: inchesToWorld(WALL_IN.depth),
}

export const MIN_FRAME_IN = 3
export const MAX_FRAME_IN = 48
export const MIN_MAT_IN = 0.25
export const MAX_MAT_IN = 6
