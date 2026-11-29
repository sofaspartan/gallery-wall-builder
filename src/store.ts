import { create } from 'zustand'
import {
  ART_PRESETS,
  SNAP_CELL,
  SNAP_GAP,
  WALL,
  type FrameShape,
  type FrameType,
  type MatShape,
  type PictureFrame,
  type PlacementMode,
} from './types'

let idCounter = 0
function nextId() {
  idCounter += 1
  return `frame-${idCounter}-${Date.now().toString(36)}`
}

function defaultSize(shape: FrameShape): { width: number; height: number } {
  if (shape === 'circle' || shape === 'square') return { width: 1.1, height: 1.1 }
  return { width: 1.4, height: 1.0 }
}

function createFrame(partial?: Partial<PictureFrame>): PictureFrame {
  const shape = partial?.shape ?? 'rectangle'
  const size = defaultSize(shape)
  return {
    id: nextId(),
    x: 0,
    y: 0.2,
    width: size.width,
    height: size.height,
    frameType: 'bezel',
    shape,
    colorId: 'walnut',
    matShape: shape === 'circle' ? 'circle' : 'rectangle',
    matColor: '#f3efe6',
    matWidth: 0.08,
    artId: ART_PRESETS[0].id,
    ...partial,
  }
}

function snapCoord(v: number, halfExtent: number, cell: number) {
  const snapped = Math.round(v / cell) * cell
  const limit = WALL.width / 2 - halfExtent - 0.05
  return Math.max(-limit, Math.min(limit, snapped))
}

function snapY(v: number, halfExtent: number, cell: number) {
  const snapped = Math.round(v / cell) * cell
  const limit = WALL.height / 2 - halfExtent - 0.05
  return Math.max(-limit, Math.min(limit, snapped))
}

/** Even spacing: pack frames toward a regular lattice with SNAP_GAP awareness */
function evenSnap(frame: PictureFrame, x: number, y: number): { x: number; y: number } {
  const cellX = frame.width + SNAP_GAP
  const cellY = frame.height + SNAP_GAP
  const pitch = Math.max(SNAP_CELL, Math.min(cellX, cellY) * 0.5)
  return {
    x: snapCoord(x, frame.width / 2, pitch),
    y: snapY(y, frame.height / 2, pitch),
  }
}

function clampManual(frame: PictureFrame, x: number, y: number) {
  const lx = WALL.width / 2 - frame.width / 2 - 0.05
  const ly = WALL.height / 2 - frame.height / 2 - 0.05
  return {
    x: Math.max(-lx, Math.min(lx, x)),
    y: Math.max(-ly, Math.min(ly, y)),
  }
}

interface GalleryState {
  frames: PictureFrame[]
  selectedId: string | null
  placementMode: PlacementMode
  isDragging: boolean
  addFrame: () => void
  selectFrame: (id: string | null) => void
  updateFrame: (id: string, patch: Partial<PictureFrame>) => void
  moveFrame: (id: string, x: number, y: number) => void
  removeSelected: () => void
  setPlacementMode: (mode: PlacementMode) => void
  setDragging: (v: boolean) => void
  setArtUpload: (id: string, url: string | undefined) => void
}

const seed: PictureFrame[] = [
  createFrame({ x: -1.6, y: 0.4, shape: 'rectangle', colorId: 'walnut', frameType: 'bezel', artId: 'haze' }),
  createFrame({
    x: 0.3,
    y: 0.6,
    shape: 'square',
    colorId: 'oak',
    frameType: 'simple',
    artId: 'meadow',
    width: 1.0,
    height: 1.0,
  }),
  createFrame({
    x: 1.8,
    y: -0.2,
    shape: 'circle',
    colorId: 'brass',
    frameType: 'victorian',
    matShape: 'circle',
    artId: 'dusk',
    width: 1.15,
    height: 1.15,
  }),
]

export const useGalleryStore = create<GalleryState>((set, get) => ({
  frames: seed,
  selectedId: seed[0].id,
  placementMode: 'snap',
  isDragging: false,

  addFrame: () => {
    const frame = createFrame({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 1.2,
      artId: ART_PRESETS[Math.floor(Math.random() * ART_PRESETS.length)].id,
    })
    const mode = get().placementMode
    const pos =
      mode === 'snap' ? evenSnap(frame, frame.x, frame.y) : clampManual(frame, frame.x, frame.y)
    const placed = { ...frame, ...pos }
    set((s) => ({ frames: [...s.frames, placed], selectedId: placed.id }))
  },

  selectFrame: (id) => set({ selectedId: id }),

  updateFrame: (id, patch) =>
    set((s) => ({
      frames: s.frames.map((f) => {
        if (f.id !== id) return f
        const next = { ...f, ...patch }
        // Keep circle square aspect
        if (patch.shape === 'circle' || patch.shape === 'square') {
          const side = patch.width ?? patch.height ?? Math.max(f.width, f.height)
          next.width = side
          next.height = side
        }
        if (patch.shape === 'rectangle' && f.shape !== 'rectangle') {
          next.width = 1.4
          next.height = 1.0
        }
        if (patch.shape && !patch.matShape) {
          next.matShape = patch.shape === 'circle' ? 'circle' : patch.shape
        }
        return next
      }),
    })),

  moveFrame: (id, x, y) => {
    const { frames, placementMode } = get()
    const frame = frames.find((f) => f.id === id)
    if (!frame) return
    const pos =
      placementMode === 'snap' ? evenSnap(frame, x, y) : clampManual(frame, x, y)
    set({
      frames: frames.map((f) => (f.id === id ? { ...f, ...pos } : f)),
    })
  },

  removeSelected: () => {
    const { selectedId, frames } = get()
    if (!selectedId) return
    const next = frames.filter((f) => f.id !== selectedId)
    set({ frames: next, selectedId: next[0]?.id ?? null })
  },

  setPlacementMode: (mode) => set({ placementMode: mode }),
  setDragging: (v) => set({ isDragging: v }),
  setArtUpload: (id, url) =>
    set((s) => ({
      frames: s.frames.map((f) => (f.id === id ? { ...f, artUrl: url } : f)),
    })),
}))

export type { FrameType, FrameShape, MatShape }
