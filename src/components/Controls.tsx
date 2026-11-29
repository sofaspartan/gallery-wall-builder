import { useRef, type ReactNode } from 'react'
import { useGalleryStore } from '../store'
import { ART_PRESETS, FRAME_COLORS, type FrameShape, type FrameType, type MatShape } from '../types'

export function Controls() {
  const frames = useGalleryStore((s) => s.frames)
  const selectedId = useGalleryStore((s) => s.selectedId)
  const placementMode = useGalleryStore((s) => s.placementMode)
  const addFrame = useGalleryStore((s) => s.addFrame)
  const updateFrame = useGalleryStore((s) => s.updateFrame)
  const removeSelected = useGalleryStore((s) => s.removeSelected)
  const setPlacementMode = useGalleryStore((s) => s.setPlacementMode)
  const setArtUpload = useGalleryStore((s) => s.setArtUpload)
  const selectFrame = useGalleryStore((s) => s.selectFrame)
  const fileRef = useRef<HTMLInputElement>(null)

  const selected = frames.find((f) => f.id === selectedId) ?? null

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

          <Field label={`Size · ${selected.width.toFixed(1)}×${selected.height.toFixed(1)}`}>
            <input
              type="range"
              min={0.7}
              max={2.2}
              step={0.05}
              value={selected.width}
              onChange={(e) => {
                const w = parseFloat(e.target.value)
                if (selected.shape === 'circle' || selected.shape === 'square') {
                  updateFrame(selected.id, { width: w, height: w })
                } else {
                  const ratio = selected.height / selected.width
                  updateFrame(selected.id, { width: w, height: Math.max(0.6, w * ratio) })
                }
              }}
            />
            {selected.shape === 'rectangle' && (
              <input
                type="range"
                min={0.6}
                max={2.0}
                step={0.05}
                value={selected.height}
                aria-label="Height"
                onChange={(e) =>
                  updateFrame(selected.id, { height: parseFloat(e.target.value) })
                }
              />
            )}
          </Field>

          <Field label="Mat">
            <div className="chip-row">
              {(
                [
                  ['rectangle', 'Rect'],
                  ['square', 'Square'],
                  ['circle', 'Circle'],
                ] as [MatShape, string][]
              ).map(([id, label]) => (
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
            <label className="range-label">
              Mat width
              <input
                type="range"
                min={0.02}
                max={0.18}
                step={0.01}
                value={selected.matWidth}
                onChange={(e) =>
                  updateFrame(selected.id, { matWidth: parseFloat(e.target.value) })
                }
              />
            </label>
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
