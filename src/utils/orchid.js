import * as THREE from 'three'
import { COMP, lerpColor, v3 } from './typographyPlacement'

const azure = [[0,'#fbfaff'],[0.19,'#b4eaff'],[0.52,'#489aff'],[0.86,'#3554da'],[1,'#99dfff']]
const lip = [[0,'#ffcb58'],[0.22,'#fff1cf'],[0.45,'#eee8ff'],[0.72,'#894ad6'],[1,'#362197']]

// Local +Y faces the viewer, -Z points toward the dorsal sepal.
export function buildOrchid(ctx, world) {
  const hinge = world(v3())
  function blade(angle, length, width, layer, isLip = false) {
    const a = angle * Math.PI / 180
    const S = (u, v, pose) => {
      const t = THREE.MathUtils.clamp(u, 0, 1)
      const wave = Math.sin(Math.PI * t)
      const w = width * Math.pow(wave, layer === 1 ? 0.48 : 0.68) * (0.65 + 0.65*t)
      const r = length * t * (pose ? 1 : 0.22)
      const s = w * v * (pose ? 1 : 0.28)
      const y = !pose ? length * t : isLip
        ? 0.14 + 0.58*t + 0.23*wave*v*v + 0.1*Math.cos(3*Math.PI*t)
        : layer*0.16*wave + 0.22*t + 0.23*wave*v*v + 0.04*Math.sin(11*t+4*v)*v*v
      return world(v3(r*Math.sin(a)+s*Math.cos(a), y, -r*Math.cos(a)+s*Math.sin(a)))
    }
    const open = 0.05 + layer*0.1, delay = 0.06 + layer*0.12
    const tint = (u,v) => lerpColor(isLip ? lip : azure, u)
      .multiplyScalar((layer === 0 ? 0.72 : 1) + 0.09*Math.cos(v*26 + u*3) + 0.2*v*v)
    const pattern = isLip ? -1 : (layer === 0 ? 6 : 4) + (ctx.pattern + Number(angle > 0)) % 2
    ctx.silk.add(S, tint, hinge, open, delay, COMP.PETAL, 1, 48, 24, pattern, true)
  }
  blade(0,1.31,0.47,0)
  for (const sign of [-1,1]) {
    blade(sign*142,1.19,0.43,0)
    blade(sign*73,1.48,0.78,1)
    blade(sign*131,0.44,0.21,2,true)
  }
  blade(180,0.73,0.29,2,true)
  blade(0,0.29,0.15,2,true)
}
