import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useGalleryStore } from '../store'
import {
  ART_PRESETS,
  FRAME_COLORS,
  MAX_FRAME_IN,
  MAX_MAT_IN,
  MAX_THICKNESS_IN,
  MIN_FRAME_IN,
  MIN_MAT_IN,
  MIN_THICKNESS_IN,
  SNAP_GRID_PRESETS,
  STANDARD_FRAME_SIZES,
  STANDARD_FRAME_THICKNESSES,
  STANDARD_MAT_BORDERS,
  type FrameShape,
  type FrameType,
  type MatShape,
} from '../types'

function nearlyEqual(a: number, b: number, eps = 0.051) {
  return Math.abs(a - b) < eps
}

function formatInches(n: number) {
  const rounded = Math.round(n * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
}

export function Controls() {
  const frames = useGalleryStore((s) => s.frames)
  const selectedId = useGalleryStore((s) => s.selectedId)
  const placementMode = useGalleryStore((s) => s.placementMode)
  const snapInches = useGalleryStore((s) => s.snapInches)
  const addFrame = useGalleryStore((s) => s.addFrame)
  const updateFrame = useGalleryStore((s) => s.updateFrame)
  const removeSelected = useGalleryStore((s) => s.removeSelected)
  const setPlacementMode = useGalleryStore((s) => s.setPlacementMode)
  const setSnapInches = useGalleryStore((s) => s.setSnapInches)
  const setArtUpload = useGalleryStore((s) => s.setArtUpload)
  const selectFrame = useGalleryStore((s) => s.selectFrame)
  const fileRef = useRef<HTMLInputElement>(null)

  const selected = frames.find((f) => f.id === selectedId) ?? null

  const [customW, setCustomW] = useState('')
  const [customH, setCustomH] = useState('')
  const [customMat, setCustomMat] = useState('')
  const [customThickness, setCustomThickness] = useState('')
  const [customSnap, setCustomSnap] = useState(String(snapInches))

  useEffect(() => {
    if (!selected) return
    setCustomW(formatInches(selected.width))
    setCustomH(formatInches(selected.height))
    setCustomMat(formatInches(selected.matWidth))
    setCustomThickness(formatInches(selected.frameThickness))
  }, [selected?.id, selected?.width, selected?.height, selected?.matWidth, selected?.frameThickness])

  useEffect(() => {
    setCustomSnap(formatInches(snapInches))
  }, [snapInches])

  const matchedSizeId =
    selected &&
    STANDARD_FRAME_SIZES.find(
      (s) =>
        (nearlyEqual(s.width, selected.width) && nearlyEqual(s.height, selected.height)) ||
        (nearlyEqual(s.width, selected.height) && nearlyEqual(s.height, selected.width)),
    )?.id

  const matchedMatId =
    selected && STANDARD_MAT_BORDERS.find((m) => nearlyEqual(m.inches, selected.matWidth))?.id

  const matchedThicknessId =
    selected &&
    STANDARD_FRAME_THICKNESSES.find((t) => nearlyEqual(t.inches, selected.frameThickness))?.id

  const applyCustomSize = () => {
    if (!selected) return
    const w = parseFloat(customW)
    const h = parseFloat(customH)
    if (!Number.isFinite(w) || !Number.isFinite(h)) return
    if (selected.shape === 'circle' || selected.shape === 'square') {
      const side = Math.max(w, h)
      updateFrame(selected.id, { width: side, height: side })
    } else {
      updateFrame(selected.id, { width: w, height: h })
    }
  }

  const applyCustomMat = () => {
    if (!selected) return
    const m = parseFloat(customMat)
    if (!Number.isFinite(m)) return
    updateFrame(selected.id, { matWidth: Math.max(MIN_MAT_IN, Math.min(MAX_MAT_IN, m)) })
  }

  const applyCustomThickness = () => {
    if (!selected) return
    const t = parseFloat(customThickness)
    if (!Number.isFinite(t)) return
    updateFrame(selected.id, {
      frameThickness: Math.max(MIN_THICKNESS_IN, Math.min(MAX_THICKNESS_IN, t)),
    })
  }

  const applyCustomSnap = () => {
    const v = parseFloat(customSnap)
    if (!Number.isFinite(v)) return
    setSnapInches(v)
  }

  const sizePresets =
    selected?.shape === 'circle' || selected?.shape === 'square'
      ? STANDARD_FRAME_SIZES.filter((s) => s.square || s.width === s.height)
      : STANDARD_FRAME_SIZES

  return (
    <aside className="panel" aria-label="Frame controls">
      <header className="panel-head">
        <div className="brand-block">
          <p className="brand">Atelier Wall</p>
          <p className="tagline">Compose your gallery in space</p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn primary" onClick={addFrame}>
            Add frame
          </button>
        </div>
      </header>

      <div className="mode-row" role="group" aria-label="Placement mode">
        <button
          type="button"
          className={placementMode === 'snap' ? 'chip active' : 'chip'}
          onClick={() => setPlacementMode('snap')}
        >
          Grid snap
        </button>
        <button
          type="button"
          className={placementMode === 'manual' ? 'chip active' : 'chip'}
          onClick={() => setPlacementMode('manual')}
        >
          Free place
        </button>
      </div>

      {placementMode === 'snap' && (
        <Field label={`Snap grid · ${formatInches(snapInches)}″`}>
          <div className="chip-row wrap">
            {SNAP_GRID_PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                className={nearlyEqual(snapInches, n) ? 'chip active' : 'chip'}
                onClick={() => setSnapInches(n)}
              >
                {formatInches(n)}″
              </button>
            ))}
          </div>
          <div className="inch-row">
            <label className="inch-field">
              <span>Custom</span>
              <input
                type="number"
                min={0.125}
                max={12}
                step={0.125}
                inputMode="decimal"
                value={customSnap}
                onChange={(e) => setCustomSnap(e.target.value)}
                onBlur={applyCustomSnap}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyCustomSnap()
                }}
                aria-label="Custom snap grid inches"
              />
              <span className="unit">in</span>
            </label>
          </div>
        </Field>
      )}

      {frames.length > 0 && (
        <div className="frame-strip" aria-label="Frames">
          {frames.map((f, i) => (
            <button
              key={f.id}
              type="button"
              className={f.id === selectedId ? 'thumb active' : 'thumb'}
              onClick={() => selectFrame(f.id)}
              aria-label={`Select frame ${i + 1}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {selected ? (
        <div className="fields">
          <Field label="Type">
            <div className="chip-row">
              {(
                [
                  ['simple', 'Simple'],
                  ['bezel', 'Bezel'],
                  ['victorian', 'Victorian'],
                ] as [FrameType, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={selected.frameType === id ? 'chip active' : 'chip'}
                  onClick={() => updateFrame(selected.id, { frameType: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </Field>

          <Field label={`Thickness · ${formatInches(selected.frameThickness)}″`}>
            <div className="chip-row wrap">
              {STANDARD_FRAME_THICKNESSES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={matchedThicknessId === t.id ? 'chip active' : 'chip'}
                  onClick={() => updateFrame(selected.id, { frameThickness: t.inches })}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="inch-row">
              <label className="inch-field">
                <span>Custom</span>
                <input
                  type="number"
                  min={MIN_THICKNESS_IN}
                  max={MAX_THICKNESS_IN}
                  step={0.125}
                  inputMode="decimal"
                  value={customThickness}
                  onChange={(e) => setCustomThickness(e.target.value)}
                  onBlur={applyCustomThickness}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomThickness()
                  }}
                  aria-label="Custom frame thickness inches"
                />
                <span className="unit">in</span>
              </label>
            </div>
            <p className="hint">Moulding face width — thin, medium, or thick for any style.</p>
          </Field>

          <Field label="Shape">
            <div className="chip-row">
              {(
                [
                  ['rectangle', 'Rect'],
                  ['square', 'Square'],
                  ['circle', 'Circle'],
                ] as [FrameShape, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={selected.shape === id ? 'chip active' : 'chip'}
                  onClick={() => updateFrame(selected.id, { shape: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Frame color">
            <div className="swatches">
              {FRAME_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  className={selected.colorId === c.id ? 'swatch active' : 'swatch'}
                  style={{ background: c.hex }}
                  onClick={() => updateFrame(selected.id, { colorId: c.id })}
                  aria-label={c.label}
                />
              ))}
            </div>
          </Field>

          <Field
            label={`Frame size · ${formatInches(selected.width)}×${formatInches(selected.height)}″`}
          >
            <div className="chip-row wrap">
              {sizePresets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={matchedSizeId === s.id ? 'chip active' : 'chip'}
                  onClick={() => {
                    if (selected.shape === 'circle' || selected.shape === 'square') {
                      const side = s.width
                      updateFrame(selected.id, { width: side, height: side })
                    } else {
                      updateFrame(selected.id, { width: s.width, height: s.height })
                    }
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="inch-row">
              <label className="inch-field">
                <span>W</span>
                <input
                  type="number"
                  min={MIN_FRAME_IN}
                  max={MAX_FRAME_IN}
                  step={0.25}
                  inputMode="decimal"
                  value={customW}
                  onChange={(e) => setCustomW(e.target.value)}
                  onBlur={applyCustomSize}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomSize()
                  }}
                  aria-label="Custom width inches"
                />
                <span className="unit">in</span>
              </label>
              <span className="inch-x" aria-hidden>
                ×
              </span>
              <label className="inch-field">
                <span>H</span>
                <input
                  type="number"
                  min={MIN_FRAME_IN}
                  max={MAX_FRAME_IN}
                  step={0.25}
                  inputMode="decimal"
                  value={customH}
                  disabled={selected.shape === 'circle' || selected.shape === 'square'}
                  onChange={(e) => setCustomH(e.target.value)}
                  onBlur={applyCustomSize}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomSize()
                  }}
                  aria-label="Custom height inches"
                />
                <span className="unit">in</span>
              </label>
            </div>
            <p className="hint">Drag the brass side handles on the wall to resize.</p>
          </Field>

          <Field label="Mat">
            <div className="chip-row">
              {(
                [
                  ['rectangle', 'Rect'],
                  ['square', 'Square'],
                  ['circle', 'Circle'],
                ] as [MatShape, string][]
              )
                .filter(([id]) => selected.shape !== 'circle' || id === 'circle')
                .map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={selected.matShape === id ? 'chip active' : 'chip'}
                    onClick={() => updateFrame(selected.id, { matShape: id })}
                  >
                    {label}
                  </button>
                ))}
            </div>
            {selected.shape === 'circle' && (
              <p className="hint">Circle frames use a circular mat opening only.</p>
            )}
            <div className="mat-colors">
              {['#f3efe6', '#1a1a1a', '#dce6e0', '#f0e0d0', '#2c3a4a'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={selected.matColor === hex ? 'swatch active' : 'swatch'}
                  style={{ background: hex }}
                  onClick={() => updateFrame(selected.id, { matColor: hex })}
                />
              ))}
            </div>
            <p className="sub-label">Border · {formatInches(selected.matWidth)}″</p>
            <div className="chip-row wrap">
              {STANDARD_MAT_BORDERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={matchedMatId === m.id ? 'chip active' : 'chip'}
                  onClick={() => updateFrame(selected.id, { matWidth: m.inches })}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="inch-row">
              <label className="inch-field">
                <span>Custom</span>
                <input
                  type="number"
                  min={MIN_MAT_IN}
                  max={MAX_MAT_IN}
                  step={0.25}
                  inputMode="decimal"
                  value={customMat}
                  onChange={(e) => setCustomMat(e.target.value)}
                  onBlur={applyCustomMat}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyCustomMat()
                  }}
                  aria-label="Custom mat border inches"
                />
                <span className="unit">in</span>
              </label>
            </div>
          </Field>

          <Field label="Picture">
            <div className="chip-row wrap">
              {ART_PRESETS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={selected.artId === a.id && !selected.artUrl ? 'chip active' : 'chip'}
                  onClick={() => {
                    if (selected.artUrl) URL.revokeObjectURL(selected.artUrl)
                    setArtUpload(selected.id, undefined)
                    updateFrame(selected.id, { artId: a.id })
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="upload-row">
              <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
                Upload image
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  if (selected.artUrl) URL.revokeObjectURL(selected.artUrl)
                  const url = URL.createObjectURL(file)
                  setArtUpload(selected.id, url)
                  e.target.value = ''
                }}
              />
            </div>
          </Field>

          <button type="button" className="btn danger" onClick={removeSelected}>
            Remove frame
          </button>
        </div>
      ) : (
        <p className="empty-hint">Tap a frame on the wall — or add one — to customize it.</p>
      )}
    </aside>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="field">
      <h3>{label}</h3>
      {children}
    </section>
  )
}
