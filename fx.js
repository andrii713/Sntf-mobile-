// Зима и ощущение скорости: падающий снег, следы шин, снег из-под колёс, шире обзор и штрихи по краям на скорости
import * as T from './lib/three.js';

export function makeFx({ scene, camera, car, winter }) {
  const N = 900, W = 28, H = 13, flakes = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) flakes.set([Math.random() * W, Math.random() * H, Math.random() * W], i * 3);
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  { const c = dot.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
  const map = new T.CanvasTexture(dot);
  const points = (n, size) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-50), 3)); const p = new T.Points(g, new T.PointsMaterial({ map, color: 0xffffff, size, transparent: true, depthWrite: false })); p.frustumCulled = false; scene.add(p); return p; };
  const fall = points(N, 0.07), spray = points(260, 0.16), vel = new Float32Array(260 * 3), life = new Float32Array(260);
  const TR = 400, track = new T.InstancedMesh(new T.PlaneGeometry(0.2, 0.62).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2a2f38, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -60 }), TR);
  track.frustumCulled = false; track.count = 0; scene.add(track);
  const lines = document.createElement('div'); lines.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 46%,rgba(255,255,255,.22) 0deg .35deg,transparent .35deg 4.6deg);-webkit-mask-image:radial-gradient(ellipse at 50% 46%,transparent 46%,#000 80%);mask-image:radial-gradient(ellipse at 50% 46%,transparent 46%,#000 80%)';
  document.querySelector('#game canvas').after(lines);
  const o = new T.Object3D(), back = new T.Vector3(); let t = 0, head = 0, drop = 0, moved = 0, was = null;

  return (dt, driving) => {
    const speed = driving ? Math.abs(car.speed) : 0, k = Math.min(1, Math.max(0, speed - 7) / 18);
    const fov = 50 + 16 * Math.min(1, speed / 28), next = T.MathUtils.damp(camera.fov, fov, 3, dt);
    if (Math.abs(next - camera.fov) > 0.01) { camera.fov = next; camera.updateProjectionMatrix(); }
    lines.style.opacity = k.toFixed(2);
    if (k) lines.style.transform = `scale(${1 + Math.random() * 0.03})`;
    fall.visible = spray.visible = track.visible = winter;
    if (!winter) return;
    t += dt;
    const p = fall.geometry.attributes.position, c = camera.position, wrap = (v, at) => ((v - at) % W + W * 1.5) % W - W / 2 + at;
    for (let i = 0; i < N; i++) p.setXYZ(i, wrap(flakes[i * 3] + Math.sin(t + i) * 0.4, c.x), ((flakes[i * 3 + 1] - t * (0.8 + (i % 5) * 0.12)) % H + H) % H, wrap(flakes[i * 3 + 2] + Math.cos(t * 0.8 + i) * 0.4, c.z));
    p.needsUpdate = true;
    const q = spray.geometry.attributes.position;
    for (let i = 0; i < 260; i++) if (life[i] > 0) { life[i] -= dt; vel[i * 3 + 1] -= 5 * dt; q.setXYZ(i, q.getX(i) + vel[i * 3] * dt, life[i] > 0 ? Math.max(0.03, q.getY(i) + vel[i * 3 + 1] * dt) : -50, q.getZ(i) + vel[i * 3 + 2] * dt); }
    const at = car.position, s = Math.sin(car.heading), cs = Math.cos(car.heading);
    if (driving && was) moved += Math.hypot(at.x - was.x, at.z - was.z);
    was = { x: at.x, z: at.z };
    if (speed > 3) for (let n = 0; n < 4; n++) { const i = drop = (drop + 1) % 260, side = n % 2 ? 0.7 : -0.7; back.set(at.x + cs * side - s * 1.5, 0.15, at.z - s * side - cs * 1.5);
      q.setXYZ(i, back.x, back.y, back.z); vel.set([-s * speed * 0.12 + (Math.random() - 0.5), 0.6 + Math.random() * 1.2, -cs * speed * 0.12 + (Math.random() - 0.5)], i * 3); life[i] = 0.55; }
    q.needsUpdate = true;
    if (moved > 0.55) { moved = 0; for (const side of [0.68, -0.68]) { o.position.set(at.x + cs * side - s * 1.25, 0.035, at.z - s * side - cs * 1.25); o.rotation.y = car.heading; o.updateMatrix(); track.setMatrixAt(head, o.matrix); head = (head + 1) % TR; track.count = Math.min(TR, track.count + 1); } track.instanceMatrix.needsUpdate = true; }
  };
}
