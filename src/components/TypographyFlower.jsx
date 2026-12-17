import { useMemo } from 'react'
import * as THREE from 'three'
import { silkVertex, silkFragment } from '../shaders/silk'
import { introVertex, introFragment } from '../shaders/wordShaders'
import { phrases } from '../utils/textAtlas'

export default function TypographyFlower({ atlas, flower, uniforms, onRead }) {
  const ink = useMemo(() => ({
    ...uniforms, uMap: { value: atlas.texture }, uRects: { value: atlas.rects },
    uAspects: { value: atlas.aspects }, uPetals: { value: atlas.petals.texture },
  }), [atlas, uniforms])
  function readFlower(event) {
    if (event.delta > 5 || uniforms.uAssemble.value < 10) return
    const { iInk, iMeta } = flower.silk.attributes
    const vertex = event.face.a
    const pattern = iInk.getX(vertex)
    if (pattern >= 0 && uniforms.uAssemble.value >= iMeta.getY(vertex)) {
      const axis = new THREE.Vector3().fromBufferAttribute(flower.silk.attributes.iAxis, vertex)
      const forward = axis.transformDirection(event.camera.matrixWorldInverse).x >= 0
      const front = event.face.normal.dot(event.ray.direction) < 0
      const x = forward ? event.uv.x : 1 - event.uv.x
      const y = forward === front ? event.uv.y : 1 - event.uv.y
      // Select the nearest line first, even when a long sentence's centre
      // is farther from the pointer than a word on the next line.
      const distance = item => Math.abs(item.y - y)*1000 + Math.abs(item.x - x)
      const { id } = atlas.petals.layouts[pattern].reduce((a,b) => distance(a) < distance(b) ? a : b)
      onRead({ id, time: event.timeStamp })
    }
  }

  return (
    <group>
      <mesh onClick={readFlower} geometry={flower.silk} frustumCulled={false} renderOrder={-1}>
        <shaderMaterial uniforms={ink} vertexShader={silkVertex} fragmentShader={silkFragment}
          side={THREE.DoubleSide} transparent depthWrite />
      </mesh>
      <instancedMesh args={[null, null, phrases.length]} frustumCulled={false} renderOrder={2}>
        <planeGeometry />
        <shaderMaterial uniforms={ink} vertexShader={introVertex} fragmentShader={introFragment}
          transparent depthWrite={false} depthTest={false} />
      </instancedMesh>
    </group>
  )
}
