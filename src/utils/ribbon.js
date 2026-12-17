import * as THREE from 'three'
import { v3, COMP } from './typographyPlacement'

export function tieRibbon(silk) {
  const knot = v3(0.05, 1.34, 0.48)
  const satin = (u,v) => new THREE.Color('#ffebcd').multiplyScalar(
    0.87 + 0.22*Math.cos(6*v+3*u) + 0.4*Math.pow(Math.abs(v),12))
  const add = S => silk.add(S, satin, knot, 0, 26, COMP.PETAL, 0.2, 44, 10)
  add((u,v) => v3(0.05+0.38*Math.sin(u*2*Math.PI),1.34+0.18*v+0.08*Math.sin(2*u*Math.PI),0.04+0.38*Math.cos(u*2*Math.PI)))
  for (const side of [-1,1]) {
    // The two sides of each loop twist past each other at the knot.
    add((u,v) => {
      const a = u*Math.PI, r = Math.sin(a)
      return knot.clone().add(v3(side*(1.08*r+0.08*v*r),
        0.28*Math.sin(2*a)+0.27*r+0.16*v*Math.cos(a), -0.2*r+0.17*v*r+0.1*Math.sin(2*a)))
    })
    add((u,v) => knot.clone().add(v3(
      side*(0.74*u + 0.1*Math.sin(6*u) + 0.14*v),
      -(side > 0 ? 1.09 : 0.89)*u+0.12*Math.abs(v)*u**8,
      0.16*Math.sin(5*u)+0.08*v*Math.sin(4*u))))
  }
  add((u,v) => knot.clone().add(v3(0.18*Math.sin(2*Math.PI*u),v*0.17,
    0.15*Math.cos(2*Math.PI*u)+0.03*v*v)))
}
