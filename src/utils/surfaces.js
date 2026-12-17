import * as THREE from 'three'
import { COMP } from './typographyPlacement'

// Each petal has its own continuous coordinates from throat to tip and
// edge to edge. The same coordinates drive the visible ink and tap picking.
export class Surfaces {
  position = []
  folded = []
  hinge = []
  color = []
  meta = []
  indices = []
  lettering = []
  directions = []
  uv = []

  add(S, tint, hinge, open, delay, comp = COMP.PETAL, sway = 1, rows = 48, cols = 24, pattern = -1, orchid = false) {
    const axis = pattern >= 0 ? S(0.74, 0, 1).sub(S(0.32, 0, 1)) : new THREE.Vector3()
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const u = i / rows, v = 2 * j / cols - 1
        const n = this.position.length / 3
        this.position.push(...S(u, v, 1))
        this.folded.push(...S(u, v, 0))
        this.hinge.push(...hinge)
        this.color.push(...tint(u, v))
        this.uv.push(u, j / cols)
        this.directions.push(...axis)
        this.lettering.push(pattern, orchid ? 1 : 0)
        this.meta.push(comp, open, sway, delay + u * 0.14)
        if (i && j) this.indices.push(n-cols-2, n-cols-1, n, n-cols-2, n, n-1)
      }
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry()
    for (const [key, data, size] of [
      ['uv', this.uv, 2], ['iAxis', this.directions, 3], ['iInk', this.lettering, 2],
      ['position', this.position, 3], ['iPos0', this.folded, 3], ['iHinge', this.hinge, 3],
      ['iColor', this.color, 3], ['iMeta', this.meta, 4],
    ]) g.setAttribute(key, new THREE.Float32BufferAttribute(data, size))
    g.setIndex(this.indices)
    return g
  }
}
