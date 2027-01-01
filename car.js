// Машина: физика DrivePhysicsLab + Rapier (подвеска, шины, задний привод, коробка), управление и звук мотора.
// Подход к рулю, разгону и звуку взят из threejs_car_demo (MIT, © 2022 Chrysovalantis Constantinou), см. CREDITS.md
import * as T from './lib/three.js';
import { isPaint, paintMat, copyPaint } from './paint.js?v=132';
import { SevUnit, sevControls } from './lib/sevdrive.js?v=3';
import { WINTER } from './square.js?v=137';

const CAR = {
  model: 'models/cars/vaz2107.glb?v=2', mass: 1050, base: 2.41, track: 0.715, wheel: 0.311, height: 0.5, // база, полуколея, радиус колеса, высота корпуса
  box: [0.83, 0.36, 2.07], boxAt: [0, 0.15, -0.25], gears: [13.7, 22.5, 33],
  tank: 39, reserve: 2 // бак, л; пока нет заправки, последние литры не тратятся
};
// Настройки езды: мотор, привод, руль, сцепление, пружины
const TUNE = {
  mass: 1050, frontWeight: 0.54, centerHeight: 0.52, engineMode: 'rated', peakTorqueNm: 92, peakPowerPs: 66, speedLimitKph: 110, drivetrain: 'rwd', tractionControl: true, targetSlip: 0.14,
  brake: 0.9, steeringSpeedReduction: 1.5, highSpeedSteering: 0.75, grip: 1.05, rearPeakSlipDeg: 7, rearSlideGripPct: 90, rearDiffLockPct: 25, frontSpring: 21, rearSpring: 17.9, frontAntiRoll: 7, rearAntiRoll: 3, rollAssist: 1, compression: 1100, rebound: 1900
};
// Машины таксиста по уровням: семёрка, потом Logan, потом E-class. Каждая следующая быстрее, лучше тормозит и держит дорогу
const CARS = [
  { len: 4.15, speed: 110, tune: {} },
  { len: 4.4, speed: 140, file: 'models/cars/logan.glb?v=1', tune: { speedLimitKph: 140, peakTorqueNm: 130, peakPowerPs: 92, brake: 1.05, grip: 1.16, rearSlideGripPct: 93, frontSpring: 24, rearSpring: 21 } },
  { len: 4.7, speed: 180, file: 'models/cars/eclass.glb?v=1', tune: { speedLimitKph: 180, peakTorqueNm: 240, peakPowerPs: 184, brake: 1.25, grip: 1.3, rearSlideGripPct: 96, frontSpring: 28, rearSpring: 25, frontAntiRoll: 12, rearAntiRoll: 7, compression: 1500, rebound: 2500 } },
  // стоят на стоянке таксопарка, берутся без такси
  { len: 4.86, speed: 190, file: 'models/cars/superb.glb?v=1', tune: { speedLimitKph: 190, peakTorqueNm: 250, peakPowerPs: 190, brake: 1.25, grip: 1.28, rearSlideGripPct: 96, frontSpring: 26, rearSpring: 23, frontAntiRoll: 11, rearAntiRoll: 6, compression: 1400, rebound: 2400 } },
  { len: 4.72, speed: 200, file: 'models/cars/e34.glb?v=1', tune: { speedLimitKph: 200, peakTorqueNm: 260, peakPowerPs: 192, brake: 1.25, grip: 1.26, rearSlideGripPct: 90, frontSpring: 30, rearSpring: 27, frontAntiRoll: 12, rearAntiRoll: 7, compression: 1500, rebound: 2500 } },
  { len: 4.47, speed: 185, file: 'models/cars/astra.glb?v=1', tune: { speedLimitKph: 185, peakTorqueNm: 230, peakPowerPs: 170, brake: 1.3, grip: 1.3, rearSlideGripPct: 96, frontSpring: 28, rearSpring: 25, frontAntiRoll: 12, rearAntiRoll: 7, compression: 1500, rebound: 2500 } }
];
// ?drift=1: пробная езда в духе CarX: держит дорогу, с ручника идёт в дрифт с дымом, руль помогает ловить занос
const DRIFT = new URLSearchParams(location.search).has('drift');
// ?drive=2: пробное вождение из «Северного округа» (автор t1mpl, Sedoy Games), см. lib/sevdrive.js и CREDITS.md
export const NEWDRIVE = new URLSearchParams(location.search).get('drive') === '2';
const MID = -0.25; // середина кузова у всех машин в одном месте, чтобы совпадали столкновения
const UP = new T.Vector3(0, 1, 0), STEP = 1 / 120, REST = 0.372;
const WHEELS = [[1, 1], [-1, 1], [1, -1], [-1, -1]]; // сторона (плюс — левая) и перед/зад

export function makeCar(scene, plaza, keepInside, x, z, heading) {
  let D = null, world = null, unit = null, box = null, lift = 0, late = 0; // физика загружается отдельно, до этого машина просто стоит
  const at = new T.Vector3(x, CAR.height, z), turn = new T.Quaternion().setFromAxisAngle(UP, heading), at0 = at.clone(), turn0 = turn.clone(), back = new T.Quaternion(0, 1, 0, 0), up = new T.Vector3();
  const read = () => { const q = unit.rotation; turn.set(q.x, q.y, q.z, q.w); up.set(0, 1, 0).applyQuaternion(turn); at.set(unit.x, unit.y, unit.z).addScaledVector(up, -lift); turn.multiply(back); }; // в движке перед машины смотрит в другую сторону
  import('./lib/drive.js').then(async (m) => {
    await m.initPhysics(); const R = m.RAPIER; world = m.createWorld();
    const ground = world.createCollider(R.ColliderDesc.cuboid(3500, 0.5, 3500).setTranslation(0, -0.5, 0));
    if (NEWDRIVE) { // свой расчёт езды, Rapier только держит машину у стен
      world.step(); unit = new SevUnit(R, world, { x, z, yaw: heading + Math.PI, y: CAR.height, halfW: CAR.box[0], halfL: CAR.box[2], offset: CAR.boxAt[2], surface: WINTER ? 0.62 : 0.83, rest: CAR.height - CAR.wheel });
      engine = m; lift = 0; tune(); box = { controls: sevControls, step() {} }; read(); at0.copy(at); turn0.copy(turn); D = R; return;
    }
    const w = CAR.box[0], l = CAR.box[2], c = CAR.boxAt, high = c[1] + CAR.height - 0.56, hull = []; // углы кузова срезаны, чтобы не цеплялся за стены
    for (const y of [high - CAR.box[1], high + CAR.box[1]]) for (const [a, b] of [[w, l - 0.35], [w - 0.28, l]]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) hull.push(sx * (a - 0.03), y, sz * (b - 0.03) - c[2]);
    const geometry = m.createVehicleGeometry({ wheelbase: CAR.base, originHeight: 0.56, radius: CAR.wheel, restLength: REST, frontArea: 1.95, chassisColliders: [{ type: 'roundedConvexHull', radiusM: 0.03, pointsM: hull }], wheels: WHEELS.map(([s, f]) => ({ x: -s * CAR.track, z: -f * CAR.base / 2, front: f > 0, width: 0.17 })) });
    const dynamics = new m.LabVehicleDynamics(geometry), suspension = dynamics.prepareSuspension; dynamics.prepareSuspension = (v, dt) => suspension.call(dynamics, v, dt, (k) => k.handle === ground.handle); // колёса опираются только на землю, а не на стены
    world.step(); unit = new m.PhysicsVehicle(world, { x, y: 0, z, yaw: heading + Math.PI }, { dynamics, tuning: m.validateVehicleTuning(TUNE) });
    engine = m; lift = unit.y - CAR.height; tune(); box = new m.DrivetrainControl(); read(); at0.copy(at); turn0.copy(turn); D = R;
  }).catch((e) => console.error(e));

  // Стены и столбы попадают в физику, только когда машина рядом
  const walls = new Map(); let wallTime = 0;
  const makeWall = (s) => { // каждая сторона контура — тонкая плита внутри здания
    const P = s.poly, list = []; let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; area += p[0] * q[1] - q[0] * p[1]; });
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 0.05) return;
      const t = 0.12, k = (area > 0 ? 1 : -1) * t / l, a = -Math.atan2(dz, dx) / 2;
      list.push(D.ColliderDesc.cuboid(l / 2, 1.5, t).setTranslation((p[0] + q[0]) / 2 - dz * k, 1.5, (p[1] + q[1]) / 2 + dx * k).setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }));
    });
    return list;
  };
  const makePost = ([px, pz, r]) => [D.ColliderDesc.cylinder(0.8, Math.max(r, 0.12)).setTranslation(px, 0.8, pz)];
  const cache = new Map();
  function surroundings() {
    const R = 9, p = at, want = new Set();
    for (const s of plaza.solids) if (p.x > s.box[0] - R && p.x < s.box[1] + R && p.z > s.box[2] - R && p.z < s.box[3] + R) want.add(s);
    for (const c of plaza.circles) if (Math.abs(c[0] - p.x) < R && Math.abs(c[1] - p.z) < R) want.add(c);
    for (const [s, b] of walls) if (!want.has(s)) { for (const c of b) world.removeCollider(c, false); walls.delete(s); }
    for (const s of want) if (!walls.has(s)) { if (!cache.has(s)) cache.set(s, Array.isArray(s) ? makePost(s) : makeWall(s)); walls.set(s, cache.get(s).map((c) => world.createCollider(c))); }
  }

  const root = new T.Group(), wheels = [], vaz = new T.Group(), others = [], halos = []; scene.add(root); root.add(vaz);
  let level = 0, shown = 0, engine = null, vazWheels = [];
  const mods = {}; // тюнинг из сервиса: двигатель, тормоза, шины, подвеска, дрифт
  const tuned = () => {
    const t = { ...TUNE, ...CARS[level].tune }, m = mods[level];
    if (DRIFT && !cab) Object.assign(t, { tractionControl: false, grip: t.grip + 0.14, rearSlideGripPct: 86, rearPeakSlipDeg: 9, rearDiffLockPct: 45, steeringSpeedReduction: 0.8, highSpeedSteering: 1, peakTorqueNm: Math.round(t.peakTorqueNm * 1.15), peakPowerPs: Math.round(t.peakPowerPs * 1.15) });
    if (!m || cab) return t;
    t.speedLimitKph += 10 * m.e; t.peakTorqueNm = Math.round(t.peakTorqueNm * (1 + 0.14 * m.e)); t.peakPowerPs = Math.round(t.peakPowerPs * (1 + 0.14 * m.e));
    t.brake += 0.15 * m.b; t.grip += 0.07 * m.t;
    if (m.s) { t.frontSpring *= 1.3; t.rearSpring *= 1.3; }
    if (m.d) { t.rearSlideGripPct -= 20; t.rearPeakSlipDeg += 3; t.tractionControl = false; }
    return t;
  };
  const tune = () => { if (!engine || !unit) return; if (NEWDRIVE) { unit.setup(level, cab ? null : mods[level], CARS[level].speed); return; } try { unit.setTuning(engine.validateVehicleTuning(tuned())); } catch (e) { console.warn(e); } };
  const dims = () => others[shown]?.dim ?? { x: CAR.track, front: CAR.base / 2, rear: -CAR.base / 2, r: CAR.wheel };
  const pose = () => {
    const k = late / STEP; root.position.lerpVectors(at0, at, k); root.quaternion.slerpQuaternions(turn0, turn, k);
    WHEELS.forEach(([s, f], i) => { const g = wheels[i], w = unit?.wheelState[i]; if (!g) return; const d = dims(); g.position.set(s * d.x, w ? lift - w.length + d.r - CAR.wheel : d.r - CAR.height, f > 0 ? d.front : d.rear); g.rotation.set(0, w ? w.steering : 0, 0); g.children[0].rotation.x = roll[i]; });
  };
  const roll = [0, 0, 0, 0];
  for (const [s] of WHEELS) { const steer = new T.Group(), spin = new T.Group(); steer.add(spin); root.add(steer); wheels.push(steer); }

  // Номера размыты: маленькая картинка, растянутая на табличку. Ставится на кузов спереди и сзади
  let blur = null;
  function plates(body, to, frontY, rearY) {
    if (!blur) { const a = document.createElement('canvas'); a.width = 34; a.height = 8; const q = a.getContext('2d'); q.fillStyle = '#dcdcd6'; q.fillRect(0, 0, 34, 8); q.fillStyle = '#2a4a8c'; q.fillRect(0, 0, 4, 8); q.fillStyle = '#222'; q.font = '700 7px sans-serif'; q.fillText('BL SN 107', 5, 6.5, 28); blur = new T.CanvasTexture(a); blur.colorSpace = T.SRGBColorSpace; }
    body.updateWorldMatrix(true, true); const ray = new T.Raycaster(), inv = body.matrixWorld.clone().invert(), turnBody = new T.Quaternion().setFromRotationMatrix(body.matrixWorld);
    for (const [end, y] of [[1, frontY], [-1, rearY]]) {
      let far = null; // самая выступающая точка кузова на высоте таблички
      for (const x of [-0.24, 0, 0.24]) for (const dy of [-0.05, 0, 0.05]) { ray.set(new T.Vector3(x, y + dy, end * 6).applyMatrix4(body.matrixWorld), new T.Vector3(0, 0, -end).applyQuaternion(turnBody)); const hit = ray.intersectObject(body, true)[0]; if (hit) { const z = hit.point.applyMatrix4(inv).z; if (far === null || z * end > far * end) far = z; } }
      if (far === null) continue;
      const m = new T.Mesh(new T.PlaneGeometry(0.57, 0.125), new T.MeshStandardMaterial({ map: blur, roughness: 0.6 })); m.position.set(0, y - CAR.height, far + end * 0.014 + (to === body ? 0 : MID)); if (end < 0) m.rotation.y = Math.PI; to.add(m);
    }
  }

  // Шашечки и фонарь TAXI
  const art = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; };
  const checks = () => art(256, 32, (q) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { q.fillStyle = (i + j) % 2 ? '#111' : '#fff'; q.fillRect(i * 16, j * 16, 16, 16); } });
  const topSign = (to, y, z) => { const word = art(128, 48, (q) => { q.fillStyle = '#ffd21e'; q.fillRect(0, 0, 128, 48); q.fillStyle = '#111'; q.font = '900 34px Inter,Roboto,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('TAXI', 64, 26); }); const lit = new T.MeshBasicMaterial({ map: word }), side = new T.MeshBasicMaterial({ color: 0xffd21e }), sign = new T.Mesh(new T.BoxGeometry(0.52, 0.18, 0.16), [side, side, side, side, lit, lit]); sign.position.set(0, y, z); to.add(sign); };

  const wanted = {};
  const repaint = (n) => { // такси — как положено, своя машина — в твоём цвете и без шашечек
    const taxi = cab && level === n;
    if (!n) { if (paintCab && !taxi) paintMat(0, paintCab, wanted[0] ?? null); return; }
    const o = others[n]; if (!o) return; for (const m of o.paint) paintMat(n, m, taxi ? 'taxi' : wanted[n] ?? null); for (const k of o.cabs) k.visible = taxi;
  };
  function load(n) { // Logan и E-class загружаются только когда понадобятся
    if (others[n] !== undefined) return; others[n] = null;
    new T.GLTFLoader().load(CARS[n].file, (gltf) => {
      const group = new T.Group(), own = [], dim = {}, body = gltf.scene; body.updateMatrixWorld(true);
      for (const [s, f] of WHEELS) { const w = body.getObjectByName((f > 0 ? 'F' : 'R') + (s > 0 ? 'L' : 'R')), p = w.position.clone(); w.removeFromParent(); w.position.set(0, 0, 0); w.traverse((o) => { if (o.isMesh) o.castShadow = true; }); own.push(w); dim.x = Math.abs(p.x); dim[f > 0 ? 'front' : 'rear'] = p.z + MID; dim.r = p.y; }
      body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.envMapIntensity = o.material.name === 'paint' ? 2 : 1.4; } });
      let from = Infinity; // с этого номера — шашечки и фонарь
      group.visible = false; // кузов пока отдельно: лучи меряют его в собственных координатах
      if (n === 1) plates(body, group, 0.4, 0.515);
      else if (n === 2) { // у машин со стоянки номера свои
        plates(body, group, 0.38, 0.72);
        from = group.children.length;
        const ray = new T.Raycaster(), mat = new T.MeshStandardMaterial({ map: checks(), roughness: 0.5 });
        for (const s of [-1, 1]) { let x = 0.9; ray.set(new T.Vector3(s * 4, 0.62, 0), new T.Vector3(-s, 0, 0)); const hit = ray.intersectObject(body, true)[0]; if (hit) x = Math.abs(hit.point.x); const m = new T.Mesh(new T.PlaneGeometry(2.1, 0.12), mat); m.position.set(s * (x + 0.012), 0.62 - CAR.height, MID); m.rotation.y = s * Math.PI / 2; group.add(m); }
        let top = 1.41; ray.set(new T.Vector3(0, 4, -0.05), new T.Vector3(0, -1, 0)); const roof = ray.intersectObject(body, true)[0]; if (roof) top = roof.point.y;
        topSign(group, top + 0.08 - CAR.height, MID - 0.05);
      }
      const cabs = group.children.slice(from); for (const k of cabs) k.userData.cab = true;
      body.traverse((o) => { if (o.isMesh && /^taxiSign/.test(o.material.name)) cabs.push(o); });
      body.position.set(0, -CAR.height, MID); group.add(body); root.add(group);
      own.forEach((w, i) => { w.visible = false; wheels[i].children[0].add(w); });
      const coat = []; body.traverse((o) => { if (isPaint(n, o) && !coat.includes(o.material)) coat.push(o.material); });
      others[n] = { group, wheels: own, dim, paint: coat, cabs }; repaint(n); show(); pose();
    }, undefined, (e) => { others[n] = undefined; console.error(e); });
  }
  function show() { // видна машина нужного уровня; пока грузится — семёрка
    shown = others[level] ? level : 0; vaz.visible = !shown;
    for (const w of vazWheels) w.visible = !shown;
    others.forEach((o, i) => { if (o) { o.group.visible = i === shown; for (const w of o.wheels) w.visible = i === shown; } });
    const k = CARS[shown].len / CARS[0].len;
    for (const [s, x, z] of halos) s.position.set(x * (shown ? 1.08 : 1), s.position.y, shown ? MID + (z - MID) * k : z);
  }
  new T.GLTFLoader().load(CAR.model, (gltf) => {
    const wheel = gltf.scene.getObjectByName('Wheel'); wheel.removeFromParent(); wheel.position.set(0, 0, 0);
    gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.name === 'CarBody' || o.name === 'Under'; o.receiveShadow = true; } });
    gltf.scene.position.y = -CAR.height; vaz.add(gltf.scene);
    const part = (n) => gltf.scene.getObjectByName(n);
    // Краска блестит и отражает небо, стёкла прозрачные
    const paint = part('CarBody').material; paint.side = T.DoubleSide; paint.roughness = 0.5; paint.metalness = 0.25; paint.envMapIntensity = 1.5; paint.color.setRGB(1.18, 1.08, 1.08);
    part('Details').material.envMapIntensity = 1.4;
    part('Windows').material = new T.MeshStandardMaterial({ color: 0x2a3438, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.34, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false }); part('Windows').renderOrder = 2;
    paintCab = paint; red = paint.map; if (cab) livery(true); repaint(0);
    plates(gltf.scene, gltf.scene, 0.42, 0.68); for (const m of gltf.scene.children.slice(-2)) if (m.geometry?.type === 'PlaneGeometry') m.position.y += CAR.height; // номера семёрки тоже размыты
    cabin(vaz); lamps(part('Details_Transparent'), root);
    vazWheels = WHEELS.map(([s], i) => { const m = wheel.clone(); m.castShadow = true; if (s < 0) m.rotation.y = Math.PI; wheels[i].children[0].add(m); return m; });
    show(); pose();
  }, undefined, (e) => console.error(e));

  // Такси: перекраска в жёлтый, шашечки по бортам и фонарь на крыше
  let paintCab = null, cab = false, red = null, yellow = null, kit = null;
  function livery(v) {
    if (!paintCab) return;
    if (!red) red = paintCab.map;
    if (v && !yellow && red?.image) {
      const im = red.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const q = cv.getContext('2d'); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, cv.width, cv.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) if (a[i] > a[i + 1] * 1.35 && a[i] > a[i + 2] * 1.25) { const k = Math.min(1.25, a[i] / 150); a[i] = 255 * Math.min(1, k); a[i + 1] = 196 * k; a[i + 2] = 20 * k; }
      q.putImageData(d, 0, 0); yellow = new T.CanvasTexture(cv); yellow.flipY = red.flipY; yellow.colorSpace = red.colorSpace; yellow.wrapS = red.wrapS; yellow.wrapT = red.wrapT; yellow.channel = red.channel;
    }
    paintCab.map = v && yellow ? yellow : red; paintCab.color.setRGB(...(v ? [1.05, 1.05, 1.05] : [1.18, 1.08, 1.08]));
    if (v && !kit) {
      kit = new T.Group(); kit.userData.cab = true; vaz.add(kit);
      const map = checks();
      for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.9, 0.11), new T.MeshStandardMaterial({ map, roughness: 0.5 })); m.position.set(s * 0.845, 0.2, -0.25); m.rotation.y = s * Math.PI / 2; kit.add(m); }
      topSign(kit, 1.04, -0.3);
    }
    if (kit) kit.visible = v;
  }

  // Салон: в модели есть только сиденья, торпедо и руль добавлены здесь
  function cabin(to) {
    const dark = new T.MeshStandardMaterial({ color: 0x1d1c1b, roughness: 0.85 }), add = (geo, x, y, z, rx = 0, parent = to) => { const m = new T.Mesh(geo, dark); m.position.set(x, y - (parent === to ? CAR.height : 0), z); m.rotation.x = rx; parent.add(m); return m; };
    add(new T.BoxGeometry(1.36, 0.05, 2.1), 0, 0.42, -0.35); add(new T.BoxGeometry(1.38, 0.2, 0.34), 0, 0.88, 0.62, 0.12); add(new T.BoxGeometry(1.34, 0.44, 0.06), 0, 0.64, 0.76); add(new T.BoxGeometry(0.4, 0.09, 0.2), 0.36, 0.99, 0.55);
    const wheel = new T.Group(); wheel.position.set(0.36, 0.94 - CAR.height, 0.27); wheel.rotation.x = -0.42; to.add(wheel); car.wheel = new T.Group(); wheel.add(car.wheel);
    add(new T.TorusGeometry(0.185, 0.013, 6, 24), 0, 0, 0, 0, car.wheel); add(new T.BoxGeometry(0.35, 0.035, 0.012), 0, 0, 0, 0, car.wheel); add(new T.BoxGeometry(0.035, 0.18, 0.012), 0, -0.09, 0, 0, car.wheel); add(new T.CylinderGeometry(0.02, 0.02, 0.3), 0, 0, 0.18, Math.PI / 2, wheel);
  }
  // Свет: светятся сами стёкла фонарей. Настоящие источники не добавляются, на телефоне это дорого
  const lights = {}, eye = new T.Vector3(); let blink = 0, turnHeld = 0;
  function lamps(lens, to) {
    const pos = lens.geometry.attributes.position, uv = lens.geometry.attributes.uv, idx = lens.geometry.index, p = new T.Vector3(); lens.updateMatrix();
    const pick = (front, side) => { const list = []; for (let i = 0; i < idx.count; i += 3) { p.set(0, 0, 0); for (let k = 0; k < 3; k++) p.add(spot.fromBufferAttribute(pos, idx.getX(i + k))); p.divideScalar(3).applyMatrix4(lens.matrix); if ((p.z > 0) === front && (!side || Math.sign(p.x) === side)) list.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)); } return list; };
    const mask = (boxes) => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const q = cv.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 512, 512); for (const [x0, x1, y0, y1, col] of boxes) { q.fillStyle = col; q.fillRect(x0 / 2, y0 / 2, (x1 - x0) / 2, (y1 - y0) / 2); } const t = new T.CanvasTexture(cv); t.flipY = false; t.colorSpace = T.SRGBColorSpace; return t; };
    const lamp = (name, tris, boxes) => { const geo = new T.BufferGeometry(); geo.setAttribute('position', pos); geo.setAttribute('uv', uv); geo.setIndex(tris); const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: mask(boxes), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, side: T.DoubleSide })); m.matrixAutoUpdate = false; m.matrix.copy(lens.matrix); m.renderOrder = 3; m.visible = false; lens.parent.add(m); (lights[name] ??= []).push(m.material); m.material.userData.mesh = m; };
    const red = [636, 848, 330, 377], white = [636, 744, 377, 428], orange = [744, 848, 377, 428];
    lamp('head', pick(true), [[80, 292, 422, 540, '#fff3d6']]); lamp('red', pick(false), [[...red, '#ff1a10']]); lamp('back', pick(false), [[...white, '#ffffff']]);
    for (const [n, s] of [['left', 1], ['right', -1]]) { lamp(n, pick(false, s), [[...orange, '#ff8a10']]); lamp(n, pick(true, s), [[232, 292, 422, 540, '#ff8a10'], [80, 100, 422, 540, '#ff8a10']]); }
    // Ореолы вокруг ламп и пятно света на дороге
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); const dot = new T.CanvasTexture(cv);
    const halo = (name, x, y, z, size, color) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, color, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.position.set(x, y - CAR.height, z); s.scale.setScalar(size); s.visible = false; s.material.userData.mesh = s; const face = Math.sign(z); s.onBeforeRender = (r, w, cam) => { to.worldToLocal(eye.setFromMatrixPosition(cam.matrixWorld)); s.material.opacity = (s.material.userData.k ?? 0) * T.MathUtils.clamp((eye.z * face - 1.5) / 2.5, 0, 1); }; to.add(s); halos.push([s, x, z]); (lights[name] ??= []).push(s.material); };
    for (const s of [-1, 1]) { halo('head', s * 0.56, 0.71, 1.84, 0.62, 0xfff0cf); halo('red', s * 0.5, 0.7, -2.32, 0.6, 0xff2a18); halo('back', s * 0.44, 0.63, -2.32, 0.3, 0xffffff); halo(s > 0 ? 'left' : 'right', s * 0.62, 0.63, -2.32, 0.42, 0xff8a10); halo(s > 0 ? 'left' : 'right', s * 0.7, 0.71, 1.8, 0.4, 0xff8a10); }
    const beam = document.createElement('canvas'); beam.width = 128; beam.height = 256; const b = beam.getContext('2d'), im = b.createImageData(128, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const f = 1 - y / 255, u = (x - 63.5) / 63.5, wide = 0.3 + f * 0.62, k = Math.max(0, 1 - (u / wide) ** 2) ** 1.5 * Math.min(1, f * 7) * (1 - f) ** 1.3, i = (y * 128 + x) * 4; im.data[i] = 255; im.data[i + 1] = 240; im.data[i + 2] = 205; im.data[i + 3] = k * 255; } b.putImageData(im, 0, 0);
    const floor = new T.Mesh(new T.PlaneGeometry(5.6, 13), new T.MeshBasicMaterial({ map: new T.CanvasTexture(beam), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.34, polygonOffset: true, polygonOffsetFactor: -30, polygonOffsetUnits: -60 }));
    floor.rotation.set(-Math.PI / 2, 0, Math.PI, 'YXZ'); floor.rotation.set(-Math.PI / 2, 0, 0); floor.scale.y = 1; car.beam = new T.Group(); floor.position.set(0, 0.06, -8.2); car.beam.add(floor); car.beam.visible = false; scene.add(car.beam);
  }
  const glow = (name, k) => { for (const m of lights[name] ?? []) { m.userData.mesh.visible = k > 0; if (m.isSpriteMaterial) m.userData.k = k * 0.8; else m.color.setScalar(k * 1.6); } };

  // Следы шин и дым
  const TRACKS = 260, trail = new T.BufferGeometry(), tp = new Float32Array(TRACKS * 12), ti = []; for (let i = 0; i < TRACKS; i++) ti.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  trail.setAttribute('position', new T.BufferAttribute(tp, 3)); trail.setIndex(ti); const track = new T.Mesh(trail, new T.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -20, polygonOffsetUnits: -40, side: T.DoubleSide })); track.frustumCulled = false; track.visible = false; scene.add(track);
  let mark = 0; const lastMark = [null, null], puffs = []; let puff = 0, puffTime = 0;
  { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 32 + (Math.random() - 0.5) * 30, y = 32 + (Math.random() - 0.5) * 30, r = 8 + Math.random() * 9, gr = q.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); } const map = new T.CanvasTexture(cv);
    for (let i = 0; i < 22; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); puffs.push({ s, t: 9, v: new T.Vector3(), size: 1, life: 1 }); } }
  const smoke = (x, y, z, color, size, life, rise) => { const p = puffs[puff = (puff + 1) % puffs.length]; p.t = 0; p.life = life; p.size = size; p.s.material.color.set(color); p.s.position.set(x, y, z); p.v.set((Math.random() - 0.5) * 0.6, rise, (Math.random() - 0.5) * 0.6); p.s.visible = true; };
  function effects(dt, hand) {
    puffTime -= dt; const slip = car.slide > 0.12 || hand && Math.abs(car.speed) > 2.5;
    [2, 3].forEach((w, k) => {
      const [s, f] = WHEELS[w], [x, z] = car.place(s * CAR.track, f * CAR.base / 2); if (!slip) { lastMark[k] = null; return; }
      const nx = Math.cos(car.heading) * 0.085, nz = -Math.sin(car.heading) * 0.085, now = [x - nx, z - nz, x + nx, z + nz], old = lastMark[k];
      if (old && Math.hypot(old[0] - now[0], old[1] - now[1]) < 0.18) return;
      if (old && Math.hypot(old[0] - now[0], old[1] - now[1]) < 2) { tp.set([old[0], 0.045, old[1], old[2], 0.045, old[3], now[0], 0.045, now[1], now[2], 0.045, now[3]], mark * 12); mark = (mark + 1) % TRACKS; trail.attributes.position.needsUpdate = true; track.visible = true; }
      lastMark[k] = now; if (puffTime <= 0) smoke(x, 0.25, z, 0xe4e4e2, DRIFT ? 2.6 : 1.5, DRIFT ? 1.5 : 0.9, 0.9);
    });
    if (slip && puffTime <= 0) puffTime = 0.07;
    if (car.health < 0.35 && car.driven && puffTime <= 0) { const [x, z] = car.place(0, 1.3); smoke(x, 1.05, z, car.health < 0.18 ? 0x3a3a3a : 0x9a9a98, 1.1, 1.3, 1.3); puffTime = 0.13; } // побитый мотор дымит
    for (const p of puffs) if (p.s.visible) { p.t += dt / p.life; if (p.t >= 1) { p.s.visible = false; continue; } p.s.position.addScaledVector(p.v, dt); p.s.scale.setScalar(p.size * (0.4 + p.t * 1.1)); p.s.material.opacity = 0.55 * (1 - p.t); }
  }

  const car = { fuel: 30, health: 1, lights: false, hand: false, signal: 0, blinkOn: false, wheel: null, beam: null, root, speed: 0, throttle: 0, slide: 0, crash: 0, driven: false, heading, position: root.position };
  let awake = 2, hurt = 0; const spot = new T.Vector3();
  car.update = (dt, input) => { // input: gas и brake 0…1, steer −1 (вправо) … 1 (влево), turn — нажатая стрелка
    car.crash = 0; hurt -= dt; blink += dt; const hand = car.driven && Boolean(input.hand); car.hand = hand;
    // Поворотники сами: держишь стрелку на небольшой скорости — мигают
    turnHeld = car.driven && Math.abs(input.steer) > 0.35 && Math.abs(car.speed) < 13 ? Math.sign(input.steer) * Math.min(1.2, Math.abs(turnHeld) * (Math.sign(turnHeld) === Math.sign(input.steer) ? 1 : 0) + dt) : turnHeld - Math.sign(turnHeld) * Math.min(Math.abs(turnHeld), dt * 1.2);
    car.signal = Math.abs(turnHeld) > 0.35 ? Math.sign(turnHeld) : 0; if (!car.signal) blink = 0; car.blinkOn = Boolean(car.signal) && blink % 0.72 < 0.4;
    glow('left', car.signal > 0 && car.blinkOn ? 1 : 0); glow('right', car.signal < 0 && car.blinkOn ? 1 : 0);
    glow('head', car.lights ? 1 : 0); glow('red', car.driven && (input.brake && car.speed > 0.5 || hand) ? 1 : car.lights ? 0.38 : 0); glow('back', car.driven && car.speed < -0.3 && input.brake ? 0.8 : 0);
    if (car.beam) { car.beam.visible = car.lights; car.beam.position.set(root.position.x, 0, root.position.z); car.beam.rotation.y = car.heading + Math.PI; }
    if (!unit) return;
    if (!car.driven && awake <= 0) { car.speed = 0; effects(dt, false); return; } // стоит на месте — не считаем
    awake = car.driven || Math.hypot(unit.speed, unit.sideSpeed) > 0.08 ? 1 : awake - dt;
    const strong = car.health < 0.3 ? 0.6 : 1; // побитая машина едет хуже
    const press = car.driven ? { gas: input.gas > 0 && !(input.brake > 0), brake: input.brake > 0, turn: input.turn ?? input.steer, handbrake: hand } : { handbrake: true };
    if (DRIFT && !NEWDRIVE && car.driven) { // помощь рулём: колёса сами смотрят туда, куда несёт машину
      const v = unit.velocity, h = car.heading, forward = v.x * Math.sin(h) + v.z * Math.cos(h), left = v.x * Math.cos(h) - v.z * Math.sin(h);
      if (forward > 4 && Math.abs(left) > 1.2) press.turn = T.MathUtils.clamp(press.turn + T.MathUtils.clamp((left - Math.sign(left) * 1.2) / forward * 1.4, -0.65, 0.65), -1, 1);
    }
    wallTime -= dt; if (wallTime <= 0) { surroundings(); wallTime = 0.12; }
    late = Math.min(late + dt, STEP * 8);
    while (late >= STEP) {
      late -= STEP; at0.copy(at); turn0.copy(turn);
      const c = box.controls(press); c.driveScale *= strong; car.crash += unit.integrate(STEP, c).collision; box.step(STEP, unit, press);
      // Край карты
      spot.set(unit.x, 0, unit.z); keepInside(spot);
      if (spot.x !== unit.x || spot.z !== unit.z) { const nx = spot.x - unit.x, nz = spot.z - unit.z, l = Math.hypot(nx, nz), v = unit.velocity, out = Math.min(0, (v.x * nx + v.z * nz) / l); unit.chassis.setTranslation({ x: spot.x, y: unit.y, z: spot.z }, true); unit.setVelocity({ x: v.x - nx / l * out, y: v.y, z: v.z - nz / l * out }); }
      if (!press.gas && !press.brake && unit.grounded && Math.abs(unit.speed) > 0.1) { const v = unit.velocity, k = 1 - Math.min(1, 1.1 * STEP / Math.hypot(v.x, v.z)); unit.setVelocity({ x: v.x * k, y: v.y, z: v.z * k }); } // накат: тормозит мотором
      read(); unit.dynamics.wheels.forEach((w, i) => { roll[i] += w.omega * STEP; });
    }
    up.set(0, 0, 1).applyQuaternion(turn); car.heading = Math.atan2(up.x, up.z);
    const v = unit.speed, a = Math.abs(v), side = Math.abs(unit.sideSpeed), force = car.driven && (press.gas || press.brake) ? unit.audioDriveForce : 0;
    car.flip = up.set(0, 1, 0).applyQuaternion(turn).y < 0.55 && a < 3 || unit.y < -1 ? (car.flip ?? 0) + dt : 0;
    if (car.flip > 1) { unit.reset({ x: unit.x, y: 0, z: unit.z, yaw: car.heading + Math.PI }); read(); at0.copy(at); turn0.copy(turn); car.flip = 0; }
    if (car.crash > 2.6 && hurt <= 0) { car.health = Math.max(0.08, car.health - (car.crash - 2) * (NEWDRIVE ? 0.011 : 0.022)); hurt = 0.3; }
    if (car.driven) car.fuel = Math.max(CAR.reserve, car.fuel - (0.004 + (force ? 0.03 : 0) + a * 0.0009) * dt);
    if (car.wheel) car.wheel.rotation.z = -unit.steer * 4.2;
    const locked = a > 4 && Math.max(...unit.dynamics.wheels.map((w) => Math.abs(w.slipRatio || 0))) > 0.5;
    car.speed = v; car.throttle = Math.min(1, force / 4000); car.slide = side > 1.2 ? Math.min(1, (side - 1.2) / 3) : locked ? 0.35 : 0;
    pose(); effects(dt, hand);
  };
  // Прямоугольник машины: человека, который стоит на её месте, сдвигает к ближнему краю
  car.push = (p, r = 0.35) => {
    const dx = p.x - root.position.x, dz = p.z - root.position.z; if (dx * dx + dz * dz > 12) return false;
    const s = Math.sin(car.heading), c = Math.cos(car.heading), w = 0.85 + r; let u = dx * c - dz * s, f = dx * s + dz * c; const f0 = -2.33 - r, f1 = 1.83 + r;
    if (Math.abs(u) >= w || f <= f0 || f >= f1) return false;
    const side = w - Math.abs(u), front = f1 - f, rear = f - f0;
    if (side <= Math.min(front, rear)) u = u < 0 ? -w : w; else f = front < rear ? f1 : f0;
    p.x = root.position.x + u * c + f * s; p.z = root.position.z - u * s + f * c; return true;
  };
  car.place = (u, f) => { const s = Math.sin(car.heading), c = Math.cos(car.heading); return [root.position.x + u * c + f * s, root.position.z - u * s + f * c]; }; // точка рядом с машиной: u — влево, f — вперёд
  car.restore = (px, pz, h) => { // поставить на сохранённое место
    x = px; z = pz; heading = car.heading = h; late = 0; awake = 2;
    if (unit) { unit.reset({ x, y: 0, z, yaw: h + Math.PI }); read(); } else { at.set(x, CAR.height, z); turn.setFromAxisAngle(UP, h); }
    at0.copy(at); turn0.copy(turn); pose();
  };
  car.tank = CAR.tank; car.level = 0;
  let lplate = null;
  car.learner = (v) => { // учебная машина: белый знак L на крыше
    if (v && !lplate) { const map = art(64, 64, (q) => { q.fillStyle = '#fff'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#d0141c'; q.font = '900 52px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('L', 32, 36); }); lplate = new T.Mesh(new T.BoxGeometry(0.34, 0.3, 0.34), new T.MeshBasicMaterial({ map })); lplate.position.set(0, 1.08, -0.3); vaz.add(lplate); }
    if (lplate) lplate.visible = v;
  };
  car.parked = (n, taxi = false) => { // стоящая копия машины уровня n для показа; null, пока модель не загрузилась
    if (n) load(n); const o = others[n]; if (n ? !o : !vazWheels.length || !yellow) return null;
    const g = new T.Group(), body = (n ? o.group : vaz).clone(true), d = o?.dim ?? { x: CAR.track, front: CAR.base / 2, rear: -CAR.base / 2, r: CAR.wheel }; body.visible = true; g.add(body);
    WHEELS.forEach(([s, f], i) => { const w = (n ? o.wheels : vazWheels)[i].clone(true); w.visible = true; w.position.set(s * d.x, d.r - CAR.height, f > 0 ? d.front : d.rear); g.add(w); });
    if (taxi) g.traverse((o) => { // такси на стоянке не меняет цвет вместе с твоей машиной
      if (!o.isMesh) return; if (/^taxiSign/.test(o.material.name)) o.visible = true;
      if (isPaint(n, o)) { o.material = copyPaint(o.material); if (n) paintMat(n, o.material, 'taxi'); else if (yellow) { o.material.map = yellow; o.material.color.setRGB(1.05, 1.05, 1.05); } }
    });
    if (taxi) g.traverse((o) => { if (o.userData.cab) o.visible = true; });
    g.position.y = CAR.height; scene.add(g); return g;
  };
  car.preload = (n) => { if (n) load(n); };
  car.mod = (n, m) => { const key = m ? JSON.stringify(m) : ''; if ((mods[n]?.key ?? '') === key) return; mods[n] = m ? { ...m, key } : undefined; if (n === level) tune(); };
  car.paint = (n, hex) => { if (wanted[n] === hex) return; wanted[n] = hex; repaint(n); };
  car.use = (n) => { cab = false; level = car.level = n; livery(false); if (n) load(n); tune(); repaint(n); show(); pose(); };
  car.taxi = (n) => { // null — обычная семёрка, 0…2 — такси этого уровня
    cab = n !== null; level = car.level = n ?? 0; livery(cab); if (level) load(level); tune(); repaint(level); show(); pose();
  };
  pose();
  return car;
}

// Звук мотора и шин собирается в браузере, файлов нет. Мотор — запись вспышек четырёх цилиндров по кругу
export function carSound(car, volume = () => 1) {
  const LOOP = 1200, IDLE = 640, MAX = 3300; let ctx = null, on = false, horn = null, gear = 0, rpm = IDLE, engine, filter, power, tire, tone, master, out;
  const noise = (sec) => { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  function build() {
    ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0; out = ctx.createGain(); out.gain.value = volume(); master.connect(out).connect(ctx.destination);
    const rate = ctx.sampleRate, gap = rate * 60 / (LOOP * 2), buffer = ctx.createBuffer(1, Math.round(64 * gap), rate), d = buffer.getChannelData(0), level = [1, 0.78, 0.92, 0.7], late = [0, 0.05, -0.03, 0.06];
    for (let i = 0; i < 64; i++) {
      const start = Math.round((i + late[i % 4] + (Math.random() - 0.5) * 0.04) * gap), k = level[i % 4] * (0.88 + Math.random() * 0.24);
      for (let j = 0; j < rate * 0.09; j++) { const t = j / rate, w = 2 * Math.PI * t; d[(start + j + d.length) % d.length] += Math.min(1, t / 0.0015) * k * (Math.sin(82 * w) * Math.exp(-t * 38) * 0.6 + Math.sin(235 * w) * Math.exp(-t * 55) * 0.8 + Math.sin(510 * w) * Math.exp(-t * 75) * 0.6 + (Math.random() * 2 - 1) * Math.exp(-t * 90) * 0.5) * 0.45; }
    }
    engine = ctx.createBufferSource(); engine.buffer = buffer; engine.loop = true;
    const growl = ctx.createWaveShaper(); growl.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.2));
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500; power = ctx.createGain(); power.gain.value = 0.4;
    engine.connect(growl).connect(filter).connect(power).connect(master); engine.start();
    const hiss = ctx.createBufferSource(); hiss.buffer = noise(2); hiss.loop = true; tone = ctx.createBiquadFilter(); tone.type = 'bandpass'; tone.Q.value = 0.7; tire = ctx.createGain(); tire.gain.value = 0; hiss.connect(tone).connect(tire).connect(master); hiss.start();
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
    Promise.all([1, 2, 3, 4, 5].map(async (n) => ctx.decodeAudioData(await (await fetch(`sounds/motor${n}.ogg?v=1`)).arrayBuffer()))).then((list) => {
      loops = list.map((b) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(master); s.start(); return { s, g }; });
    }).catch((e) => console.warn(e)); // не загрузились — остаётся прежний звук
  }
  let loops = null;
  return {
    level() { if (ctx) out.gain.setTargetAtTime(volume(), ctx.currentTime, 0.05); },
    start() { try { if (!ctx) build(); on = true; ctx.resume(); master.gain.setTargetAtTime(0.4, ctx.currentTime, 0.15); } catch (e) { console.warn(e); } },
    revs: 0,
    horn(press) { // двухтоновый сигнал
      if (press && ctx && on && !horn) { const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.02); f.connect(g).connect(master); horn = { g, o: [415, 520].map((q) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(f); o.start(); return o; }) }; }
      else if (!press && horn) { const q = horn; horn = null; q.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); q.o.forEach((o) => o.stop(ctx.currentTime + 0.25)); }
    },
    stop() { this.horn(false); if (!ctx) return; on = false; master.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => { if (!on) ctx.suspend(); }, 900); },
    update(dt) {
      const v = Math.abs(car.speed), G = CAR.gears.map((g) => g * CARS[car.level ?? 0].speed / CARS[0].speed);
      if (gear < G.length - 1 && v > G[gear]) gear++; else if (gear > 0 && v < G[gear - 1] - 1.5) gear--;
      rpm += (Math.min(MAX, Math.max(IDLE + car.throttle * 300, MAX * v / G[gear])) - rpm) * Math.min(1, 7 * dt); const k = (rpm - IDLE) / (MAX - IDLE); this.revs = Math.max(0, Math.min(1, rpm / MAX));
      if (!on || !ctx) return; const now = ctx.currentTime;
      // ВАЗ и Logan звучат записями мотора на 1000…5000 оборотах, соседние плавно смешиваются; у новых машин прежний звук
      const real = loops && (car.level ?? 0) < 2, r = 1000 + Math.max(0, Math.min(1, k)) * 3500, i = Math.min(3, Math.floor(r / 1000) - 1), t = r / 1000 - 1 - i, gain = 0.4 + car.throttle * 0.25;
      loops?.forEach((l, n) => { const w = !real ? 0 : n === i ? Math.cos(t * Math.PI / 2) : n === i + 1 ? Math.sin(t * Math.PI / 2) : 0; l.g.gain.setTargetAtTime(w * gain, now, 0.05); l.s.playbackRate.setTargetAtTime(r / ((n + 1) * 1000), now, 0.03); });
      engine.playbackRate.setTargetAtTime(rpm / LOOP, now, 0.03); filter.frequency.setTargetAtTime(800 + k * 1500 + car.throttle * 1300, now, 0.06); power.gain.setTargetAtTime(real ? 0 : 0.4 + k * 0.15 + car.throttle * 0.25, now, 0.06);
      tone.frequency.setTargetAtTime(car.slide ? 900 : 120 + v * 22, now, 0.05); tire.gain.setTargetAtTime(Math.min(1, v / 18) * 0.3 + car.slide * 0.5, now, 0.06);
      if (car.crash > 1.5) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(0.35); f.type = 'lowpass'; f.frequency.value = 700; g.gain.setValueAtTime(Math.min(1.4, car.crash / 6), now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.32); s.connect(f).connect(g).connect(master); s.start(); }
    }
  };
}
