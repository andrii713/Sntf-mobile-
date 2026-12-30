// Барьер-аура там, где дальше нельзя: тёмная дымка с тонкой красной линией у земли
import * as T from './lib/three.js';

const material = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  vertexShader: 'varying vec2 u; varying float d; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); d = -m.z; gl_Position = projectionMatrix * m; }',
  fragmentShader: `varying vec2 u; varying float d;
  void main(){
    float y = u.y, line = smoothstep(.04, .015, abs(y - .03)), glow = pow(max(0., 1. - y * 2.6), 2.) * .5, smoke = pow(1. - y, 1.3) * .8;
    vec2 g = vec2(u.x * 6., y * 12.), c = floor(g); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
    float dot_ = step(.965, h) * smoothstep(.22, .05, length(fract(g) - .5)) * (1. - y);
    float red = clamp(line + glow + dot_, 0., 1.), a = max(smoke, red) * smoothstep(260., 90., d);
    if (a < .01) discard;
    gl_FragColor = vec4(mix(vec3(.035, .015, .028), vec3(.9, .09, .2), red), a);
  }` });

// куски: [x, z, угол, длина]
export function auraWall(parts, height = 2.6) {
  const pos = [], uv = [], at = [];
  for (const [x, z, a, len] of parts) {
    const dx = Math.cos(a) * len / 2, dz = -Math.sin(a) * len / 2, q = [[x - dx, 0, z - dz, 0, 0], [x + dx, 0, z + dz, len / 2.3, 0], [x + dx, height, z + dz, len / 2.3, 1], [x - dx, height, z - dz, 0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], q[i][1], q[i][2]); uv.push(q[i][3] + (x + z) % 7, q[i][4]); }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.computeBoundingSphere();
  return new T.Mesh(geo, material);
}
