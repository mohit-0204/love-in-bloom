import gsap from 'gsap'

export const DURATION = 32

export function createGrowthTimeline(u, cam, { onComplete } = {}) {
  for (const k of ['uGrow','uAssemble','uLeaf','uLeafOpen','uSway','uDust']) u[k].value = 0
  Object.assign(cam, { radius: 5.5, az: -19, el: 7, ty: 2.4 })
  const tl = gsap.timeline({ defaults: { lazy: false, ease: 'sine.inOut' }, onComplete })
  return tl.to(u.uAssemble, { value: DURATION, duration: DURATION, ease: 'none' }, 0)
    .to(u.uDust, { value: 1, duration: 3 }, 0)
    .to(u.uGrow, { value: 1, duration: 5, ease: 'power1.out' }, 4)
    .to(u.uLeaf, { value: 1, duration: 7 }, 6)
    .to(u.uLeafOpen, { value: 1, duration: 8 }, 8)
    .to(u.uSway, { value: 1, duration: 5 }, 18)
    .to(cam, { radius: 9, ty: 2.6, az: -13, duration: 4 }, 0)
    .to(cam, { radius: 8.7, ty: 7.68, az: -24, el: 17, duration: 5.8 }, 4)
    .to(cam, { radius: 8.6, ty: 7.52, az: 12, el: 22, duration: 6.2 }, 9.8)
    .to(cam, { radius: 12.8, ty: 6.37, az: -8, el: 15, duration: 6 }, 16)
    .to(cam, { radius: 13.8, ty: 5.91, az: 7, el: 12, duration: 5 }, 22)
    .to(cam, { radius: 16.6, ty: 4.7, az: 0, el: 10, duration: 5 }, 27)
}
