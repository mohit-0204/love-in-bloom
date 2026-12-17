import { tieRibbon } from './ribbon'
import { Surfaces } from './surfaces'
import { buildOrchid } from './orchid'
import * as THREE from 'three'
import { v3, COMP, rng32, lerpColor } from './typographyPlacement'

const DEG = Math.PI / 180
const GOLDEN = 137.50776 * DEG
const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep

const PAL = {
  filament: [[0, '#dde8c9'], [0.45, '#f6eee9'], [1, '#ffeef4']],
  anther: [[0, '#ba632b'], [0.45, '#ffd58a'], [1, '#ffe47a']],
  pistil: [[0, '#a8c682'], [0.55, '#e2ecc9'], [1, '#fff5eb']],
  stem: [[0, '#0d3524'], [0.5, '#1d6a45'], [1, '#4f9d6e']],
  leaf: [[0, '#12462d'], [0.45, '#76a98a'], [1, '#9ad3a6']],
}

/** Stem guide: a gently S-curved cubic from the mirror floor up to the receptacle. */
export const STEM = {
  P0: v3(0, 0, 0),
  P1: v3(0.75, 2.2, -0.4),
  P2: v3(-0.6, 4.25, 0.4),
  P3: v3(-0.37, 7.03, -0.67),
}

const stemRadius = (t) => 0.075 + 0.045 * Math.pow(1 - t, 1.4) + 0.06 * Math.pow(1 - smooth(t, 0, 0.05), 2)

function buildStem(ctx, stemCurve) {
  const SEG = 300
  const frames = { normals: [], binormals: [] }
  let Nn = v3(1, 0, 0)
  for (let i = 0; i <= SEG; i++) {
    const T = stemCurve.getTangent(i / SEG).normalize()
    Nn = Nn.clone().addScaledVector(T, -Nn.dot(T)).normalize()
    frames.normals.push(Nn)
    frames.binormals.push(T.clone().cross(Nn).normalize())
  }
  const stemSurface = (rScale) => (t, ang) => {
    const tt = clamp(t, 0, 1)
    const C = stemCurve.getPoint(tt)
    const i = Math.round(tt * SEG)
    const r = stemRadius(tt) * rScale
    return C.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
  }
  const core = stemSurface(0.78)
  ctx.silk.add((u,v) => core(u,v*Math.PI), u => lerpColor(PAL.stem,u),
    v3(),0,0,COMP.STEM,0,48,10)

}

function buildLilyLeaves(ctx, stemCurve, sway, index) {
  const { rnd } = ctx
  // Slender lance-shaped lily leaves spiraled naturally up the stem
  const leaves = Array.from({ length: 8 }, (_, i) => {
    const k = i / 7
    return {
      t: 0.34 + k * 0.47,
      az: 35 + index * 87 + i * (GOLDEN / DEG) + (rnd() - 0.5) * 14,
      L: 2.35 - k * 0.75 + rnd() * 0.16,
      W: 0.38 - k * 0.11,
      elev: [85, 68 - k * 14],
      droop: [6, 52 - k * 14],
      fold: [1.15, 0.28],
      twist: (i % 2 ? 1 : -1) * (0.22 + rnd() * 0.16),
    }
  })

  // Fan longer blades out behind the flowers, leaving the fronts unobstructed.
  // Each row gives stem position, azimuth, length, half-width, lift and droop.
  const sprays = [
    [[0.57, 206, 3.12, 0.53, 58, 66], [0.56, -32, 3.68, 0.57, 70, 58],
     [0.48, 130, 2.18, 0.36, 72, 74]],
    [[0.55, 187, 3.46, 0.43, 43, 84], [0.71, 198, 3.74, 0.43, 57, 69],
     [0.42, 155, 2.83, 0.39, 51, 83]],
    [[0.48, -11, 3.63, 0.46, 49, 81], [0.73, -23, 3.75, 0.45, 57, 91],
     [0.39, 19, 2.85, 0.37, 46, 72], [0.65, -45, 3.82, 0.31, 81, 57]],
  ]
  for (const [t, az, L, W, lift, arc] of sprays[index]) {
    leaves.push({ t, az, L, W, elev: [85, lift], droop: [6, arc],
      fold: [1.15, 0.35], twist: Math.cos(az * DEG) * (1.22 + t * 0.5) })
  }

  leaves.forEach((lf, li) => {
    const order = li < 8 ? li : 2 + (li - 8) * 1.4
    const base = stemCurve.getPoint(lf.t)
    const D = v3(Math.cos(lf.az * DEG), 0, Math.sin(lf.az * DEG))
    base.addScaledVector(D, stemRadius(lf.t) * 0.82)
    const up = v3(0, 1, 0)
    const Lt = D.clone().cross(up).normalize()
    const N = 64
    const mid = [0, 1].map((pose) => {
      const arr = []
      let x = 0, y = 0
      for (let i = 0; i <= N; i++) {
        const e = (lf.elev[pose] - lf.droop[pose] * Math.pow(i / N, 1.35)) * DEG
        arr.push([x, y, e])
        x += (Math.cos(e) * lf.L) / N
        y += (Math.sin(e) * lf.L) / N
      }
      return arr
    })
    const shape = (u) => {
      const t = clamp(u, 0, 1)
      return 0.12 * Math.pow(1 - t, 2) + 0.9 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.58))), 0.8)
    }
    const S = (u, v, pose) => {
      const f = clamp(u, 0, 1) * N
      const i = Math.min(N - 1, Math.floor(f))
      const k = f - i
      const A = mid[pose][i], B = mid[pose][i + 1]
      const x = A[0] + (B[0] - A[0]) * k
      const y = A[1] + (B[1] - A[1]) * k
      const e = A[2] + (B[2] - A[2]) * k
      const nUp = D.clone().multiplyScalar(-Math.sin(e)).addScaledVector(up, Math.cos(e))
      const tw = lf.twist * u
      const lat = Lt.clone().multiplyScalar(Math.cos(tw)).addScaledVector(nUp, Math.sin(tw))
      const nn = Lt.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(nUp, Math.cos(tw))
      const w = lf.W * shape(u) * (pose === 0 ? 0.36 : 1)
      return base.clone().addScaledVector(D, x).addScaledVector(up, y).addScaledVector(lat, v * w)
        .addScaledVector(nn, lf.fold[pose] * Math.abs(v) * w * 0.75)
    }
    const hinge = S(0, 0, 1)
    ctx.silk.add(S, (u,v) => lerpColor(PAL.leaf, 0.24 + 0.44*u + 0.2*v*v), hinge,
      order * 0.08, order * 0.09, COMP.LEAF, sway(hinge), 30, 10)

  })
}

const lilyTepalShape = (u) => {
  const t = clamp(u, 0, 1)
  const throat = 0.09 * Math.pow(1 - t, 2.2)
  const blade = 0.99 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.91))), 0.79)
  return throat + blade
}

function makeTepalGuide(P, toWorld) {
  const N = 112
  const er = v3(Math.cos(P.theta), 0, Math.sin(P.theta))
  const lateral = v3(-er.z, 0, er.x)
  const twist = 0.26 * Math.sin(P.seed + 1.3)
  const cl = [0, 1].map((pose) => {
    const phi = P.phi[pose] * DEG
    const bend = P.bend[pose] * DEG
    const arr = []
    let rho = 0, y = 0
    for (let k = 0; k <= N; k++) {
      const t = k / N
      // The blade flares first, then turns sharply back in its last quarter.
      const flare = 0.63 * smooth(t, 0, 0.82) + 0.37 * smooth(t, 0.67, 0.99)
      const curl = (41 + 7 * Math.cos(P.seed)) * DEG * smooth(t, 0.76, 1)
      const a = phi + (pose ? bend * flare + curl : bend * t ** 1.45)
      arr.push([rho, y, a])
      rho += (Math.sin(a) * P.L) / N
      y += (Math.cos(a) * P.L) / N
    }
    return arr
  })
  const up = v3(0, 1, 0)
  return (u, v, pose) => {
    const f = clamp(u, 0, 1) * N
    const k = Math.min(N - 1, Math.floor(f))
    const q = f - k
    const A = cl[pose][k], B = cl[pose][k + 1]
    const rho = P.r0 + A[0] + (B[0] - A[0]) * q
    const y = A[1] + (B[1] - A[1]) * q
    const a = A[2] + (B[2] - A[2]) * q
    const t = clamp(u, 0, 1)
    if (!pose) {
      const radius = P.r0 + 0.29 * Math.sin(Math.PI * t) - 0.075 * t
      const angle = P.theta + v * 0.46 * (1 - smooth(t, 0.85, 1))
      return toWorld(v3(radius * Math.cos(angle), y + P.lift, radius * Math.sin(angle)))
    }
    const edge = smooth(t, 0.17, 0.63) * (1 - 0.75 * smooth(t, 0.74, 0.96))
    const wave = Math.sin(21*t + P.seed + 1.7*v) + 0.32*Math.sin(39*t - 2*v + P.seed)
    const w = P.W * lilyTepalShape(t) * (1 + 0.105 * edge * wave * v*v)
    const s = v * w
    const Rw = Math.max(rho, 0.14) / Math.max(P.wrap[pose], 0.05)
    const al = clamp(s / Rw, -2.4, 2.4)
    const c = er.clone().multiplyScalar(rho - Rw)
    const ea = v3(Math.cos(P.theta + al), 0, Math.sin(P.theta + al))
    const nin = ea.clone().multiplyScalar(-Math.cos(a)).addScaledVector(up, Math.sin(a))
    const cup = P.cup[pose] * w * v * v * (0.28 + 0.72 * (1 - smooth(u, 0.35, 1)))
    const roll = P.roll[pose] * w * (smooth(u, 0.32, 0.96) * Math.pow(Math.abs(v), 2.1) + 0.25 * smooth(u, 0.75, 1))
    const keel = -P.keel[pose] * P.W * Math.exp(-v * v * 18) * Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.68))
    // Fade the scallops to a single tip and twist each side around the midrib.
    const ruffle = 0.235 * w * edge * wave * Math.abs(v) ** 2.4
    const torsion = twist * s * smooth(t, 0.32, 0.98) * pose
    const drift = 0.23 * Math.cos(P.seed) * t*t * pose
    const point = c.addScaledVector(ea, Rw).addScaledVector(up, y + P.lift)
      .addScaledVector(lateral, drift).addScaledVector(nin, cup - roll + keel + ruffle + torsion)
    // Keep each blade inside its own 60-degree sector, including in the bud.
    // Ease into the boundary so the margins stay curved near the throat.
    const radius = Math.hypot(point.x, point.z)
    const angle = Math.atan2(point.dot(lateral), point.dot(er))
    const limit = 28.5 * DEG
    const bounded = angle / (1 + (angle / limit) ** 6) ** (1 / 6)
    point.x = radius * Math.cos(P.theta + bounded)
    point.z = radius * Math.sin(P.theta + bounded)
    return toWorld(point)
  }
}

function drawLilyTepal(ctx, P, toWorld, pattern, dBase, openDelay) {
  const S = makeTepalGuide(P, toWorld)
  // A shared pivot keeps interpolation inside the same angular sector.
  const hinge = toWorld(v3())
  const blush = [[0,'#fff2d6'],[0.14,'#f78fb8'],[0.46,'#ffadc9'],[0.78,'#ffbfdc'],[1,'#fff4f7']]
  ctx.silk.add(S, (u,v) => {
    const c = lerpColor(blush, u).lerp(new THREE.Color('#fff4f7'), smooth(Math.abs(v), 0.62, 1)*0.88)
    return c.multiplyScalar(0.95 + 0.04*Math.cos(34*v + 2*u) - 0.15*Math.exp(-v*v*65))
  }, hinge, openDelay, dBase, COMP.PETAL, 1, 88, 32, pattern)
}

function buildTubePart(ctx, centerline, rFn, { palette, comp, hinge, delayBase, openDelay }) {
  const S = (u, ang, pose) => {
    const p = centerline(clamp(u, 0, 1), pose)
    const p2 = centerline(clamp(u + 1e-3, 0, 1), pose)
    const T = p2.sub(p)
    if (T.lengthSq() < 1e-12) T.set(0, 1, 0)
    T.normalize()
    const ref = Math.abs(T.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0)
    const N = ref.clone().cross(T).normalize()
    const B = T.clone().cross(N).normalize()
    const r = rFn(u, pose)
    return p.addScaledVector(N, Math.cos(ang) * r).addScaledVector(B, Math.sin(ang) * r)
  }
  ctx.silk.add((u,v,pose) => S(u,(v+1)*Math.PI,pose),
    (u) => lerpColor(palette,u), hinge, openDelay, delayBase, comp, 1, 24, 10)

}

function buildLilyCenter(ctx, toWorld) {
  const { rnd } = ctx
  const up = v3(0, 1, 0)

  // Central pistil (style + 3-lobed stigma)
  const pistilAxis = (u, pose) => {
    const L = pose === 0 ? 1.55 : 2.26
    const curve = pose === 0 ? 0.02 : 0.2
    return toWorld(v3(curve * Math.pow(u, 1.8), 0.06 + L * u, curve * 0.45 * Math.pow(u, 2)))
  }
  const pistilHinge = pistilAxis(0, 1)
  buildTubePart(ctx, pistilAxis, (u) => 0.034 * (1 - 0.32 * u) + 0.054 * smooth(u, 0.84, 0.97), {
    palette: PAL.pistil, comp: COMP.PETAL, hinge: pistilHinge, delayBase: 0.54, openDelay: 0.32,
  })
  // 3 stigma lobes at the tip
  const tip = [0, 1].map((pose) => pistilAxis(1, pose))
  for (let l = 0; l < 3; l++) {
    const ang = (l / 3) * Math.PI * 2 + 0.4
    const dir = v3(Math.cos(ang), 0.35, Math.sin(ang)).normalize()
    const lobeAxis = (u, pose) => tip[pose].clone().addScaledVector(dir, (pose === 0 ? 0.04 : 0.1) * u)
    buildTubePart(ctx, lobeAxis, (u) => 0.048 * Math.sin(Math.PI * clamp(u, 0.05, 0.95)), {
      palette: PAL.pistil, comp: COMP.PETAL, hinge: pistilHinge, delayBase: 0.7, openDelay: 0.32,
    })
  }

  // 6 arching stamens topped with oblong golden-amber anthers
  for (let i = 0; i < 6; i++) {
    const theta = (i / 6) * Math.PI * 2 + Math.PI / 6 + (rnd() - 0.5) * 0.06
    const er = v3(Math.cos(theta), 0, Math.sin(theta))
    const lat = v3(-Math.sin(theta), 0, Math.cos(theta))
    const Lfil = 1.94 + (i % 2) * 0.14 + rnd() * 0.08
    const open = 0.36 + i * 0.024

    const filAxis = (u, pose) => {
      const L = pose === 0 ? 1.38 : Lfil
      const r0 = pose === 0 ? 0.05 : 0.08
      const phi = (pose === 0 ? 2 : 12) * DEG
      const bend = (pose === 0 ? -3.5 : 42) * DEG
      const a = phi + bend * Math.pow(u, 1.5)
      const rho = r0 + Math.sin(a * 0.72) * L * u * 0.68
      const y = 0.07 + Math.cos(a * 0.42) * L * u
      return toWorld(er.clone().multiplyScalar(rho).addScaledVector(up, y))
    }
    const filHinge = filAxis(0, 1)
    buildTubePart(ctx, filAxis, (u) => 0.039 * (1 - 0.3 * u), {
      palette: PAL.filament, comp: COMP.PETAL, hinge: filHinge, delayBase: 0.56 + i * 0.02, openDelay: open,
    })

    // Versatile T-bar anther balanced across the filament tip
    const antherAxis = (u, pose) => {
      const tipPos = filAxis(1, pose)
      const tan = filAxis(1, pose).sub(filAxis(0.96, pose)).normalize()
      const dir = pose === 0
        ? tan.clone().multiplyScalar(0.85).addScaledVector(lat, 0.3).normalize()
        : lat.clone().multiplyScalar(0.88).addScaledVector(tan, 0.32).normalize()
      const half = pose === 0 ? 0.14 : 0.21
      return tipPos.addScaledVector(dir, (u - 0.5) * 2 * half)
    }
    buildTubePart(ctx, antherAxis, (u, pose) => (pose === 0 ? 0.04 : 0.094) * Math.pow(Math.max(0.15, Math.sin(Math.PI * clamp(u, 0, 1))), 0.55), {
      palette: PAL.anther, comp: COMP.PETAL, hinge: filHinge, delayBase: 0.72 + i * 0.02, openDelay: open,
    })
  }
}

function lily(ctx, toWorld, rnd) {
  // 3 outer tepals (lower tier) + 3 slightly broader inner petals (upper tier)
  for (let i = 0; i < 3; i++) {
    const j = () => rnd() - 0.5
    drawLilyTepal(ctx, {
      theta: (i / 3) * Math.PI * 2 + j() * 0.035,
      r0: 0.14,
      L: 3.29 + j() * 0.32,
      W: 0.88 + j() * 0.16,
      lift: -0.02,
      seed: rnd() * 6,
      phi: [10, 28 + j() * 14],
      bend: [-19, 139 + j() * 26],
      wrap: [0.76, 0.16],
      cup: [0.58, 0.4],
      roll: [0, 0.27],
      keel: [0.02, 0.06],
    }, toWorld, (ctx.pattern + i) % 4, 0.06 + i * 0.04, 0.03 + i * 0.055)
  }

  for (let i = 0; i < 3; i++) {
    const j = () => rnd() - 0.5
    drawLilyTepal(ctx, {
      theta: ((i + 0.5) / 3) * Math.PI * 2 + j() * 0.035,
      r0: 0.1,
      L: 3.08 + j() * 0.35,
      W: 1.04 + j() * 0.16,
      lift: 0.04,
      seed: rnd() * 6,
      phi: [8, 20 + j() * 11],
      bend: [-16, 124 + j() * 25],
      wrap: [0.82, 0.18],
      cup: [0.62, 0.48],
      roll: [0, 0.23],
      keel: [0.02, 0.055],
    }, toWorld, (ctx.pattern + 3 + i) % 4, 0.24 + i * 0.04, 0.22 + i * 0.055)
  }

  const base = toWorld(v3())
  ctx.silk.add((u,v) => toWorld(v3(0.24*u*Math.cos(v*Math.PI), 0.12*(1-u*u), 0.24*u*Math.sin(v*Math.PI))),
    u => new THREE.Color('#ffdf9e').lerp(new THREE.Color('#fff4db'),u),base,0,0.14,COMP.PETAL,1,8,24)
  buildLilyCenter(ctx, toWorld)

}

// Position, facing direction, roll, scale, arrival and opening times in seconds.
const heads = [
  [STEM.P3, v3(-0.28,0.91,1), -0.26, 0.91, 7, 10],
  [v3(-3.37,4.97,0.35), v3(-0.54,0.51,1), 0.12, 0.71, 13, 16],
  [v3(2.82,5.84,0.49), v3(0.46,0.29,1), -0.56, 0.79, 15, 18.4],
  [v3(-0.85,3.94,2.16), v3(-0.32,0.57,1), -0.46, 0.94, 20, 22.3],
  [v3(1.53,3.45,1.45), v3(0.45,0.18,1), 0.22, 0.79, 21.5, 23.8],
]

export function buildFlower({ seed = 11 } = {}) {
  const rnd = rng32(seed)
  const ctx = { rnd, silk: new Surfaces() }
  const sway = p => clamp(p.y / STEM.P3.y, 0, 1)
  heads.forEach(([base, axis, roll, scale, arrival, opening], index) => {
    const x = base.x
    const curve = index === 0 ? new THREE.CubicBezierCurve3(...Object.values(STEM))
      : new THREE.CubicBezierCurve3(v3(-x*0.14,0,0.14*(index-2)), v3(x*0.14,1.9,-0.13),
          v3(x*0.46,3.4,base.z*0.41),base)
    buildStem(ctx,curve)
    if (index < 3) buildLilyLeaves(ctx,curve,sway,index)
    const q = new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),axis.clone().normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(v3(0,1,0),roll))
    const world = p => p.multiplyScalar(scale).applyQuaternion(q).add(base)
    const first = ctx.silk.meta.length
    ctx.pattern = index
    if (index < 3) lily(ctx,world,rng32(seed + index * 73))
    else buildOrchid(ctx,world)
    for (let i=first; i<ctx.silk.meta.length; i+=4) {
      ctx.silk.meta[i+3] = arrival + ctx.silk.meta[i+3]*4
      ctx.silk.meta[i+1] = opening + ctx.silk.meta[i+1]*4
    }
  })
  // Short leaves sweep across the central stem behind the orchids.
  const main = new THREE.CubicBezierCurve3(...Object.values(STEM))
  for (const [t, reach, rise, bend] of [[0.58,1.56,2.56,0.56], [0.54,-1.69,2.38,0.81], [0.5,0.92,1.85,0.57]]) {
    const root = main.getPoint(t)
    const blade = (u, v, pose) => {
      const w = 0.36 * Math.sin(Math.PI*u) ** 0.8
      const x = reach*u**1.6
      return root.clone().add(v3(pose ? x + v*w : 0.19*x + v*w*0.28,
        rise*u + bend*Math.sin(Math.PI*u) - v*w*0.65*Math.sign(reach),
        u*0.57 + w*(0.5*v*v + 0.34*v)))
    }
    ctx.silk.add(blade, (u,v) => lerpColor(PAL.leaf, 0.16 + 0.37*u + 0.16*v*v + 0.2*Math.exp(-v*v*180)),
      root,0.31,0.42,COMP.LEAF,sway(root),36,18)
  }
  tieRibbon(ctx.silk)
  return { silk: ctx.silk.geometry() }
}
