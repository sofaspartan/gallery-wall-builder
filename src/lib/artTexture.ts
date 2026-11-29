import * as THREE from 'three'
import { ART_PRESETS } from '../types'

const cache = new Map<string, THREE.CanvasTexture>()

function parseGradient(fill: string, ctx: CanvasRenderingContext2D, size: number) {
  const match = fill.match(/linear-gradient\(([^,]+),\s*(.+)\)/)
  if (!match) {
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, size, size)
    return
  }
  const angleStr = match[1].trim()
  const stopsStr = match[2]
  const angleDeg = parseFloat(angleStr) || 180
  const rad = ((angleDeg - 90) * Math.PI) / 180
  const x0 = size / 2 - (Math.cos(rad) * size) / 2
  const y0 = size / 2 - (Math.sin(rad) * size) / 2
  const x1 = size / 2 + (Math.cos(rad) * size) / 2
  const y1 = size / 2 + (Math.sin(rad) * size) / 2
  const grad = ctx.createLinearGradient(x0, y0, x1, y1)
  const stopRe = /(#[0-9a-fA-F]{3,8})\s+(\d+)%/g
  let m: RegExpExecArray | null
  let found = false
  while ((m = stopRe.exec(stopsStr))) {
    found = true
    grad.addColorStop(parseInt(m[2], 10) / 100, m[1])
  }
  if (!found) {
    const colors = stopsStr.match(/#[0-9a-fA-F]{3,8}/g) ?? ['#888', '#444']
    colors.forEach((c, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), c))
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Soft grain for presence
  ctx.globalAlpha = 0.08
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#fff' : '#000'
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2)
  }
  ctx.globalAlpha = 1
}

export function getArtTexture(artId: string): THREE.CanvasTexture {
  const cached = cache.get(artId)
  if (cached) return cached

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const preset = ART_PRESETS.find((a) => a.id === artId) ?? ART_PRESETS[0]
  parseGradient(preset.fill, ctx, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  cache.set(artId, tex)
  return tex
}

const urlCache = new Map<string, THREE.Texture>()

export function getUrlTexture(url: string): THREE.Texture {
  const cached = urlCache.get(url)
  if (cached) return cached
  const loader = new THREE.TextureLoader()
  const tex = loader.load(url)
  tex.colorSpace = THREE.SRGBColorSpace
  urlCache.set(url, tex)
  return tex
}
