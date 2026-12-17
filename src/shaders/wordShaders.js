// One readable line per phrase, converging on the growing stems at the end.
export const introVertex = /* glsl */ `
  uniform float uAssemble, uAspects[5];
  uniform vec4 uRects[5];
  varying vec2 vUv;
  varying float opacity;
  void main() {
    if (cameraPosition.y < 0. || uAssemble >= 5.1) { gl_Position = vec4(2.,2.,2.,1.); return; }
    int id = gl_InstanceID;
    float row = float(gl_InstanceID);
    float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
    float h = min(0.114, 1.58*aspect/uAspects[1]);
    float t = smoothstep(3.4 + row*0.10, 5.1, uAssemble);
    float y = (2.-row) * min(0.246, h*2.5);
    vec2 centre = vec2(0.055*sin(row*2.4+uAssemble*0.6),y);
    vec2 size = vec2(h*uAspects[id]/aspect,h);
    vec2 p = mix(centre,vec2(0.,-0.68),t) + position.xy*size*(1.-0.96*t);
    gl_Position = vec4(p,0.,1.);
    vUv = uRects[id].xy + uv*uRects[id].zw;
    opacity = smoothstep(0.,0.75,uAssemble-0.21*row)*(1.-smoothstep(0.18,0.8,t));
  }
`
export const introFragment = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying float opacity;
  void main() {
    gl_FragColor = vec4(1.,0.57,0.74,opacity*texture2D(uMap,vUv).a);
  }
`
