export const silkVertex = /* glsl */ `
  attribute vec2 iInk;
  attribute vec3 iAxis, iColor;
  attribute vec3 iPos0, iHinge;
  attribute vec4 iMeta;
  uniform float uGrow, uAssemble, uLeaf, uLeafOpen, uTime, uSway;
  varying vec3 tint, world;
  varying float reveal;
  varying vec2 inkUV;
  varying vec2 pattern;
  varying float inkOpacity, direction;
  void main() {
    bool leaf = iMeta.x < 1.5;
    float open = leaf ? smoothstep(0.,0.4,uLeafOpen-iMeta.y*0.6)
                      : smoothstep(0.,3.2,uAssemble-iMeta.y);
    reveal = leaf ? (uLeaf - iMeta.w*0.72)/0.28 : (uAssemble-iMeta.w-0.65)/0.9;
    vec3 a = iPos0-iHinge, b = position-iHinge;
    vec3 p = iHinge + normalize(mix(a,b,open)+1e-6)*mix(length(a),length(b),open);
    float sw = iMeta.z*uSway;
    if (iMeta.x < 0.5) {
      reveal = (uGrow - iMeta.w/0.14)*16.;
      sw = clamp(p.y/7.05,0.,1.)*uSway;
    }
    float z = sw*0.028*sin(uTime*0.5), x = sw*0.02*sin(uTime*0.37+1.3);
    p.yz = mat2(cos(x),sin(x),-sin(x),cos(x))*p.yz;
    p.xy = mat2(cos(z),sin(z),-sin(z),cos(z))*p.xy;
    world = p;
    tint = iColor.rgb;
    pattern = iInk;
    inkUV = uv;
    inkOpacity = smoothstep(0.25,0.9,open);
    vec3 axis = iAxis;
    axis.yz = mat2(cos(x),sin(x),-sin(x),cos(x))*axis.yz;
    axis.xy = mat2(cos(z),sin(z),-sin(z),cos(z))*axis.xy;
    vec2 along = (mat3(viewMatrix)*axis).xy;
    direction = along.x < 0. ? -1. : 1.;
    gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
  }
`
export const silkFragment = /* glsl */ `
  uniform sampler2D uPetals;
  varying vec3 tint, world;
  varying float reveal;
  varying vec2 inkUV;
  varying vec2 pattern;
  varying float inkOpacity, direction;
  void main() {
    if (reveal <= 0.) discard;
    vec3 n = normalize(cross(dFdx(world), dFdy(world)));
    vec3 view = normalize(cameraPosition-world);
    float rim = pow(1.-abs(dot(n,view)), 2.);
    float key = dot(n,normalize(vec3(-0.45,0.78,0.6)));
    float light = 0.54 + 0.39*key + 0.24*rim;
    vec3 col = tint*light + rim*0.075*vec3(1.,0.74,0.84);
    float ink = 0.;
    if (pattern.x >= 0.) {
      // The surface grid winds across the blade before advancing toward
      // the tip. Flip the second coordinate on the front to keep type upright.
      float tile = floor(pattern.x + 0.5);
      vec2 signUV = vec2(direction, gl_FrontFacing ? -direction : direction);
      vec2 local = (inkUV - 0.5)*signUV + 0.5;
      vec2 tileOrigin = vec2(mod(tile,2.), 3.-floor(tile/2.));
      vec2 atlasScale = vec2(0.5,0.25);
      vec2 sampleUV = (tileOrigin + local)*atlasScale;
      vec4 lettering = textureGrad(uPetals, sampleUV, dFdx(inkUV)*signUV*atlasScale,
                        dFdy(inkUV)*signUV*atlasScale);
      ink = lettering.r*inkOpacity*0.68;
      float shadow = (lettering.a-lettering.r)*inkOpacity;
      col *= 1.-shadow*0.52;
    }
    col = mix(col, vec3(1.,0.93,0.98),ink);
    gl_FragColor = vec4(col,mix(0.89,1.,ink)*smoothstep(0.,1.,reveal));
  }
`
