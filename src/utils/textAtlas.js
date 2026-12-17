import * as THREE from 'three'

export const phrases = ['I Love You', 'I Love You Piggy', 'Alaabu', 'My Suar', 'Mi amour']

// Each tile contains complete sentences. Keep a clear space after each
// period and leave more room around the narrow, curved ends of outer rows.
const tileWidth = 1536
const tileHeight = 768
const tiles = 8

function makePetalTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = tileWidth * 2
  canvas.height = tileHeight * (tiles / 2)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(0,0,0,0.48)'
  const layouts = []
  for (let tile = 0; tile < tiles; tile++) {
    const orchid = tile >= 4
    const rows = orchid ? (tile >= 6 ? 5 : 7) : 11
    const pitch = tileHeight * 0.92 / rows
    const size = pitch * 0.89
    ctx.font = `bold ${size}px Georgia, "Times New Roman", serif`
    ctx.lineWidth = size * 0.067
    const gap = size * 0.78
    const labels = phrases.map(text => text + '.')
    const widths = labels.map(text => ctx.measureText(text).width)
    const layout = []
    const x0 = tile % 2 * tileWidth
    const y0 = Math.floor(tile / 2) * tileHeight
    for (let row = 0; row < rows; row++) {
      const v = (row + 0.5) / rows
      const edge = Math.abs(2*v - 1)
      const available = tileWidth * (0.82 - 0.19 * edge ** 2)
      const line = []
      let width = 0
      let next = (row * 3 + tile) % phrases.length
      while (true) {
        const id = widths.findIndex((_, k) => {
          const candidate = (next + k) % phrases.length
          return candidate !== line.at(-1) && width + widths[candidate] <= available
        })
        if (id < 0) break
        const chosen = (next + id) % phrases.length
        line.push(chosen)
        width += widths[chosen] + gap
        next = (chosen + 1) % phrases.length
      }
      const y = 0.04 + 0.92*v
      let x = (tileWidth - width + gap)/2
      for (const id of line) {
        const baseline = y0 + y*tileHeight + size*0.29
        ctx.strokeText(labels[id], x0 + x, baseline + 0.018*size)
        ctx.fillText(labels[id], x0 + x, baseline)
        layout.push({ id, x: (x + widths[id]/2)/tileWidth, y })
        x += widths[id] + gap
      }
    }
    layouts.push(layout)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  texture.premultiplyAlpha = true
  return { texture, layouts }
}

// Isolate each line in a padded cell so mipmaps can't mix neighbouring phrases.
export function buildAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256 * phrases.length
  const ctx = canvas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'white'
  ctx.font = 'bold 112px Georgia, "Times New Roman", serif'
  const aspects = []
  const rects = []
  phrases.forEach((text, i) => {
    const m = ctx.measureText(text)
    const w = Math.ceil(m.width) + 24
    const h = 132
    const y = 256*i + 128
    ctx.fillText(text, 512, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent)/2)
    aspects.push(w/h)
    rects.push(new THREE.Vector4((512-w/2)/canvas.width, 1-(y+h/2)/canvas.height,
      w/canvas.width, h/canvas.height))
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  return { texture, aspects, rects, petals: makePetalTexture() }
}
