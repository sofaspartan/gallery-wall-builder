import { create } from 'zustand'
import {
  ART_PRESETS,
  DEFAULT_SNAP_INCHES,
  DEFAULT_THICKNESS_IN,
  MAX_FRAME_IN,
  MAX_THICKNESS_IN,
  MIN_FRAME_IN,
  MIN_THICKNESS_IN,
  WALL_IN,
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
  if (shape === 'circle' || shape === 'square') return { width: 12, height: 12 }
  return { width: 16, height: 20 }
}

function createFrame(partial?: Partial<PictureFrame>): PictureFrame {
  const shape = partial?.shape ?? 'rectangle'
  const size = defaultSize(shape)
  return {
    id: nextId(),
    x: 0,
    y: 2,
    width: size.width,
    height: size.height,
    frameType: 'bezel',
    shape,
    colorId: 'walnut',
    matShape: shape === 'circle' ? 'circle' : 'rectangle',
    matColor: '#f3efe6',
    matWidth: 1.5,
    frameThickness: DEFAULT_THICKNESS_IN,
    artId: ART_PRESETS[0].id,
    ...partial,
  }
}

function clampSize(n: number) {
  return Math.max(MIN_FRAME_IN, Math.min(MAX_FRAME_IN, n))
}

function snapValue(v: number, cell: number) {
  if (cell <= 0) return v
  return Math.round(v / cell) * cell
}

function snapCoord(v: number, halfExtent: number, cell: number) {
  const snapped = snapValue(v, cell)
  const limit = WALL_IN.width / 2 - halfExtent - 0.5
  return Math.max(-limit, Math.min(limit, snapped))
}

function snapY(v: number, halfExtent: number, cell: number) {
  const snapped = snapValue(v, cell)
  const limit = WALL_IN.height / 2 - halfExtent - 0.5
  return Math.max(-limit, Math.min(limit, snapped))
}

function evenSnap(
  frame: PictureFrame,
  x: number,
  y: number,
  snapInches: number,
): { x: number; y: number } {
  const cell = Math.max(0.125, snapInches)
  return {
    x: snapCoord(x, frame.width / 2, cell),
    y: snapY(y, frame.height / 2, cell),
  }
}

function clampManual(frame: PictureFrame, x: number, y: number) {
  const lx = WALL_IN.width / 2 - frame.width / 2 - 0.5
  const ly = WALL_IN.height / 2 - frame.height / 2 - 0.5
  return {
    x: Math.max(-lx, Math.min(lx, x)),
    y: Math.max(-ly, Math.min(ly, y)),
  }
}

export type ResizeEdge = 'n' | 's' | 'e' | 'w'

interface GalleryState {
  frames: PictureFrame[]
  selectedId: string | null
  placementMode: PlacementMode
  snapInches: number
  isDragging: boolean
  addFrame: () => void
  selectFrame: (id: string | null) => void
  updateFrame: (id: string, patch: Partial<PictureFrame>) => void
  moveFrame: (id: string, x: number, y: number) => void
  resizeFrame: (id: string, edge: ResizeEdge, worldHitX: number, worldHitY: number) => void
  removeSelected: () => void
  setPlacementMode: (mode: PlacementMode) => void
  setSnapInches: (inches: number) => void
  setDragging: (v: boolean) => void
  setArtUpload: (id: string, url: string | undefined) => void
}

const seed: PictureFrame[] = [
  createFrame({
    x: -20,
    y: 5,
    shape: 'rectangle',
    colorId: 'champagne',
    frameType: 'bezel',
    artId: 'haze',
    width: 16,
    height: 20,
    matWidth: 2,
    frameThickness: 1.5,
  }),
  createFrame({
    x: 4,
    y: 8,
    shape: 'square',
    colorId: 'oak',
    frameType: 'simple',
    artId: 'meadow',
    width: 12,
    height: 12,
    matWidth: 1.5,
    frameThickness: 0.75,
  }),
  createFrame({
    x: 22,
    y: -3,
    shape: 'circle',
    colorId: 'gilt',
    frameType: 'victorian',
    matShape: 'circle',
    artId: 'dusk',
    width: 14,
    height: 14,
    matWidth: 1.5,
    frameThickness: 1.75,
  }),
]

export const useGalleryStore = create<GalleryState>((set, get) => ({
  frames: seed,
  selectedId: seed[0].id,
  placementMode: 'snap',
  snapInches: DEFAULT_SNAP_INCHES,
  isDragging: false,

  addFrame: () => {
    const frame = createFrame({
      x: (Math.random() - 0.5) * 24,
      y: (Math.random() - 0.5) * 16,
      artId: ART_PRESETS[Math.floor(Math.random() * ART_PRESETS.length)].id,
    })
    const { placementMode, snapInches } = get()
    const pos =
      placementMode === 'snap'
        ? evenSnap(frame, frame.x, frame.y, snapInches)
        : clampManual(frame, frame.x, frame.y)
    const placed = { ...frame, ...pos }
    set((s) => ({ frames: [...s.frames, placed], selectedId: placed.id }))
  },

  selectFrame: (id) => set({ selectedId: id }),

  updateFrame: (id, patch) =>
    set((s) => ({
      frames: s.frames.map((f) => {
        if (f.id !== id) return f
        const next = { ...f, ...patch }
        if (patch.width != null) next.width = clampSize(patch.width)
        if (patch.height != null) next.height = clampSize(patch.height)
        if (patch.matWidth != null) {
          next.matWidth = Math.max(0.25, Math.min(6, patch.matWidth))
        }
        if (patch.frameThickness != null) {
          next.frameThickness = Math.max(
            MIN_THICKNESS_IN,
            Math.min(MAX_THICKNESS_IN, patch.frameThickness),
          )
        }
        // Keep circle / square aspect
        if (patch.shape === 'circle' || patch.shape === 'square') {
          const side = clampSize(patch.width ?? patch.height ?? Math.max(f.width, f.height))
          next.width = side
          next.height = side
        } else if (
          (next.shape === 'circle' || next.shape === 'square') &&
          (patch.width != null || patch.height != null)
        ) {
          const side = clampSize(patch.width ?? patch.height ?? next.width)
          next.width = side
          next.height = side
        }
        if (patch.shape === 'rectangle' && f.shape !== 'rectangle') {
          next.width = 16
          next.height = 20
        }
        if (patch.shape && !patch.matShape) {
          next.matShape = patch.shape === 'circle' ? 'circle' : patch.shape
        }
        // Circle frames only support circular mat openings
        if (next.shape === 'circle') {
          next.matShape = 'circle'
        }
        // Re-clamp position after size change so frame stays on wall
        const clamped = clampManual(next, next.x, next.y)
        next.x = clamped.x
        next.y = clamped.y
        return next
      }),
    })),

  moveFrame: (id, x, y) => {
    const { frames, placementMode, snapInches } = get()
    const frame = frames.find((f) => f.id === id)
    if (!frame) return
    const pos =
      placementMode === 'snap'
        ? evenSnap(frame, x, y, snapInches)
        : clampManual(frame, x, y)
    set({
      frames: frames.map((f) => (f.id === id ? { ...f, ...pos } : f)),
    })
  },

  resizeFrame: (id, edge, hitXIn, hitYIn) => {
    const { frames, placementMode, snapInches } = get()
    const frame = frames.find((f) => f.id === id)
    if (!frame) return

    const lockAspect = frame.shape === 'circle' || frame.shape === 'square'
    let { x, y, width, height } = frame
    const left = x - width / 2
    const right = x + width / 2
    const top = y + height / 2
    const bottom = y - height / 2

    const snap = (v: number) =>
      placementMode === 'snap' ? snapValue(v, Math.max(0.125, snapInches)) : v

    if (edge === 'e') {
      const newRight = Math.max(left + MIN_FRAME_IN, snap(hitXIn))
      width = clampSize(newRight - left)
      if (lockAspect) height = width
      x = left + width / 2
      if (lockAspect) y = bottom + height / 2
    } else if (edge === 'w') {
      const newLeft = Math.min(right - MIN_FRAME_IN, snap(hitXIn))
      width = clampSize(right - newLeft)
      if (lockAspect) height = width
      x = right - width / 2
      if (lockAspect) y = bottom + height / 2
    } else if (edge === 'n') {
      const newTop = Math.max(bottom + MIN_FRAME_IN, snap(hitYIn))
      height = clampSize(newTop - bottom)
      if (lockAspect) width = height
      y = bottom + height / 2
      if (lockAspect) x = left + width / 2
    } else if (edge === 's') {
      const newBottom = Math.min(top - MIN_FRAME_IN, snap(hitYIn))
      height = clampSize(top - newBottom)
      if (lockAspect) width = height
      y = top - height / 2
      if (lockAspect) x = left + width / 2
    }

    width = clampSize(width)
    height = clampSize(height)
    const next = { ...frame, width, height, x, y }
    const pos = clampManual(next, next.x, next.y)
    set({
      frames: frames.map((f) => (f.id === id ? { ...f, ...pos, width, height } : f)),
    })
  },

  removeSelected: () => {
    const { selectedId, frames } = get()
    if (!selectedId) return
    const next = frames.filter((f) => f.id !== selectedId)
    set({ frames: next, selectedId: next[0]?.id ?? null })
  },

  setPlacementMode: (mode) => set({ placementMode: mode }),
  setSnapInches: (inches) =>
    set({ snapInches: Math.max(0.125, Math.min(12, inches)) }),
  setDragging: (v) => set({ isDragging: v }),
  setArtUpload: (id, url) =>
    set((s) => ({
      frames: s.frames.map((f) => (f.id === id ? { ...f, artUrl: url } : f)),
    })),
}))

export type { FrameType, FrameShape, MatShape }
