import * as THREE from 'three'

const metalCache = new Map<string, THREE.CanvasTexture>()
const giltCache = new Map<string, THREE.CanvasTexture>()
const TEX_REV = 'v2'

function hexToRgb(hex: string) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

/** Fine linear brush strokes for champagne / silver bezel rails */
export function getBrushedMetalMap(hex: string) {
  const key = `${TEX_REV}:${hex.toLowerCase()}`
  const hit = metalCache.get(key)
  if (hit) return hit

  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const { r, g, b } = hexToRgb(hex)
  ctx.fillStyle = `rgb(${r},${g},${b})`
  ctx.fillRect(0, 0, size, size)

  for (let i = 0; i < 180; i++) {
    const y = (i / 180) * size + (Math.random() - 0.5) * 1.5
    const lift = (Math.random() - 0.42) * 28
    ctx.strokeStyle = `rgba(${clamp(r + lift)},${clamp(g + lift)},${clamp(b + lift * 0.85)},${0.08 + Math.random() * 0.18})`
    ctx.lineWidth = 0.6 + Math.random() * 1.4
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y + (Math.random() - 0.5) * 2)
    ctx.stroke()
  }

  // Soft specular streaks — stronger so face-on gallery lighting still reads metal
  for (let i = 0; i < 28; i++) {
    const y = Math.random() * size
    ctx.strokeStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.18})`
    ctx.lineWidth = 1 + Math.random() * 2.5
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(size, y)
    ctx.stroke()
  }
  // Broad highlight band across the bullnose face
  const band = ctx.createLinearGradient(0, size * 0.25, 0, size * 0.75)
  band.addColorStop(0, 'rgba(255,255,255,0)')
  band.addColorStop(0.45, 'rgba(255,255,255,0.22)')
  band.addColorStop(0.55, 'rgba(255,255,255,0.08)')
  band.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = band
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 8)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  metalCache.set(key, tex)
  return tex
}

/** Aged gilt / oil-gilded acanthus-ish face for Victorian bands */
export function getGiltOrnamentMap(hex: string) {
  const key = `${TEX_REV}:${hex.toLowerCase()}`
  const hit = giltCache.get(key)
  if (hit) return hit

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const { r, g, b } = hexToRgb(hex)

  // Warm mid-gilt ground (not umber — reference is gold leaf overall)
  ctx.fillStyle = `rgb(${clamp(r + 18)},${clamp(g + 8)},${clamp(b)})`
  ctx.fillRect(0, 0, size, size)

  // Stippled sandy / burnished ground
  for (let i = 0; i < 2800; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const lift = (Math.random() - 0.25) * 48
    ctx.fillStyle = `rgba(${clamp(r + lift)},${clamp(g + lift * 0.9)},${clamp(b + lift * 0.45)},0.4)`
    ctx.fillRect(x, y, 1.4, 1.4)
  }

  const period = 72
  for (let x0 = -period; x0 < size + period; x0 += period) {
    drawAcanthusScroll(ctx, x0 + period * 0.5, size * 0.5, period * 0.42, r, g, b)
  }

  // Soft undercut channels only (keep face reading as gilt)
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0, 'rgba(40,12,0,0.28)')
  grad.addColorStop(0.1, 'rgba(40,12,0,0)')
  grad.addColorStop(0.9, 'rgba(40,12,0,0)')
  grad.addColorStop(1, 'rgba(40,12,0,0.28)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(5, 1.15)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  giltCache.set(key, tex)
  return tex
}

function drawAcanthusScroll(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  r: number,
  g: number,
  b: number,
) {
  ctx.save()
  ctx.translate(cx, cy)

  // Central rib — bright burnish
  ctx.strokeStyle = `rgb(${clamp(r + 90)},${clamp(g + 70)},${clamp(b + 35)})`
  ctx.lineWidth = scale * 0.12
  ctx.beginPath()
  ctx.moveTo(-scale * 0.9, 0)
  ctx.quadraticCurveTo(0, -scale * 0.15, scale * 0.9, 0)
  ctx.stroke()

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.5) / 4
      const lx = -scale * 0.75 + t * scale * 1.5
      const ly = side * scale * (0.15 + t * 0.35)
      // Alternate highlight leaf vs soft recess (still gilt, not brown wood)
      ctx.fillStyle =
        i % 2 === 0
          ? `rgb(${clamp(r + 85)},${clamp(g + 65)},${clamp(b + 25)})`
          : `rgb(${clamp(r - 8)},${clamp(g - 18)},${clamp(b - 12)})`
      ctx.beginPath()
      ctx.ellipse(lx, ly, scale * 0.28, scale * 0.14, side * 0.6 + t, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = `rgba(255,236,190,${0.35 + (i % 2) * 0.25})`
      ctx.beginPath()
      ctx.ellipse(lx + side * scale * 0.12, ly - side * scale * 0.05, scale * 0.1, scale * 0.06, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

function clamp(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)))
}

export function isMetallicColor(colorId: string) {
  return colorId === 'brass' || colorId === 'champagne' || colorId === 'silver' || colorId === 'gilt'
}

/** Projection depth from face width + style (inches) */
export function mouldingDepthInches(type: 'simple' | 'bezel' | 'victorian', thicknessIn: number) {
  if (type === 'simple') return Math.max(0.25, thicknessIn * 0.55)
  if (type === 'bezel') return Math.max(0.35, thicknessIn * 0.72)
  return Math.max(0.45, thicknessIn * 0.65)
}
