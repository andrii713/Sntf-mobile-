import { buildSalon, SALON } from './salon.js?v=128';
import { makeTuning, cleanTune, SITES } from './tune.js?v=132';
import { auraWall } from './aura.js?v=127';
import { makeShop } from './shop.js?v=134';
import { buildParked } from './parked.js?v=134';
// SNTF MOBILE: персонаж, площадка, камера и управление.
import * as THREE from './lib/three.js';
import FENCE from './fence-data.js?v=141';
import { buildSquare, CINE, WINTER } from './square.js?v=137';
import { makeFx } from './fx.js?v=136';
import { makePeople } from './people.js?v=127';
import { makeAnimals } from './animals.js?v=127';
import { buildXmas } from './xmas.js?v=23';
import { buildSchools, makeSchool } from './school.js?v=127';
import { bigMap } from './map.js?v=28';
import { makeGas } from './gas.js?v=127';
import { makeEmote } from './emote.js?v=127';
import { makeGrandmas } from './grandma.js?v=127';
import { makeHoles } from './holes.js?v=127';
import { makeCourier } from './courier.js?v=127';
import { makeSnow } from './snow.js?v=127';
import { makeQuests } from './quest.js?v=137';
import { makeCar, carSound, NEWDRIVE } from './car.js?v=136';
import { startAccount } from './account.js?v=138';
import { makeTaxi, graph, route as roadRoute } from './taxijob.js?v=127';
import { parks } from './fill.js?v=127';
import { sound } from './sound.js?v=29';
import { makeWeapons } from './weapons.js?v=5';

const WALK_SPEED = 1.25;  // метров в секунду
const RUN_SPEED = 5.2;
const JUMP_SPEED = 4.2;
const GRAVITY = 12;
// проёмы в границе: ORSO и сервис на БАМе, ORSO у центра
const OPENINGS = [[-126, -66, -733, -655], [763, 807, -301, -261]];
// Где можно ходить: площадь и отдельно площадь у примэрии и парк. Прямоугольники: запад, восток, север, юг
const ZONES = [[-300, 214, -214, 214], [70, 330, -430, -190], [200, 420, -345, -92], [284, 330, -66, -26], [890, 1012, -900, -775] /* двор AvtoKris */, ...OPENINGS];
const EDGE = [[-812,-2367],[-819,-2372],[-827,-2371],[-862,-2338],[-912,-2310],[-1122,-2290],[-1202,-2150],[-1164,-2050],[-1170,-2041],[-1169,-2033],[-1163,-2028],[-1155,-2028],[-1152,-2020],[-802,-1500],[-621,-1217],[-625,-1210],[-624,-1202],[-618,-1197],[-610,-1199],[-342,-780],[-223,-807],[-51,-610],[-40,-604],[37,-516],[124,-447],[131,-432],[129,-430],[70,-430],[70,-402],[-7,-363],[-66,-328],[-95,-316],[-160,-303],[-253,-277],[-267,-271],[-275,-264],[-277,-259],[-275,-249],[-264,-245],[-255,-252],[-123,-288],[-81,-219],[-88,-214],[-300,-214],[-300,-69],[-317,-60],[-555,101],[-583,74],[-607,57],[-659,29],[-715,12],[-774,6],[-832,12],[-888,29],[-940,57],[-986,94],[-1006,116],[-1038,165],[-1051,191],[-1068,248],[-1072,277],[-1072,336],[-1061,393],[-1044,436],[-1049,442],[-1049,450],[-1043,455],[-1034,455],[-1006,496],[-964,538],[-915,571],[-888,583],[-832,600],[-774,606],[-715,600],[-659,583],[-607,556],[-583,538],[-542,496],[-509,448],[-486,393],[-479,365],[-474,306],[-479,248],[-486,219],[-509,165],[-535,125],[-300,-32],[-300,214],[-67,214],[-78,232],[-80,247],[-67,262],[-50,272],[-81,383],[-79,391],[-73,396],[-66,395],[-60,389],[-9,214],[6,214],[3,229],[1,278],[5,286],[13,289],[20,287],[24,280],[26,231],[29,214],[110,214],[142,364],[147,370],[155,371],[163,366],[164,359],[133,214],[214,214],[214,156],[276,146],[380,135],[389,130],[389,118],[379,112],[243,127],[232,37],[372,37],[389,29],[411,11],[496,100],[502,103],[508,102],[514,94],[512,85],[429,-4],[447,-22],[470,11],[517,69],[525,72],[534,71],[567,43],[568,37],[566,32],[556,27],[550,29],[527,47],[488,-3],[464,-38],[530,-100],[566,-168],[582,-216],[593,-265],[597,-306],[597,-342],[595,-352],[590,-357],[583,-358],[577,-355],[573,-349],[572,-293],[561,-232],[469,-253],[459,-249],[472,-307],[470,-334],[467,-340],[461,-343],[438,-342],[436,-378],[534,-402],[541,-410],[541,-416],[538,-421],[528,-424],[432,-400],[394,-478],[384,-483],[379,-482],[375,-478],[373,-469],[409,-395],[330,-376],[330,-430],[279,-430],[538,-595],[553,-573],[586,-594],[593,-589],[603,-588],[629,-595],[650,-611],[651,-619],[643,-626],[643,-631],[729,-686],[729,-369],[725,-365],[724,-360],[725,-355],[729,-351],[729,-314],[723,-311],[720,-303],[722,-296],[729,-293],[728,-264],[730,-257],[735,-252],[742,-250],[749,-251],[755,-256],[758,-265],[952,-265],[952,-400],[1174,-400],[1174,-710],[952,-710],[952,-775],[867,-775],[923,-811],[908,-834],[920,-843],[923,-850],[932,-846],[937,-847],[941,-851],[965,-825],[948,-805],[947,-800],[950,-794],[956,-791],[963,-792],[982,-813],[984,-807],[1003,-780],[998,-772],[1000,-764],[1009,-760],[1017,-764],[1025,-775],[1025,-784],[1003,-816],[996,-848],[978,-872],[955,-893],[1044,-964],[1049,-973],[1047,-982],[1037,-990],[1026,-988],[883,-875],[846,-935],[836,-946],[784,-1027],[414,-789],[522,-621],[307,-482],[302,-491],[345,-522],[437,-576],[442,-582],[441,-589],[435,-594],[427,-593],[334,-538],[285,-504],[280,-490],[290,-472],[251,-446],[241,-462],[242,-465],[255,-481],[275,-526],[325,-585],[328,-596],[321,-606],[349,-645],[351,-651],[348,-657],[341,-660],[334,-657],[301,-613],[299,-605],[306,-593],[259,-538],[243,-503],[217,-529],[249,-578],[314,-657],[316,-665],[310,-673],[303,-674],[296,-670],[253,-620],[228,-587],[226,-599],[188,-645],[179,-651],[170,-652],[160,-651],[148,-644],[145,-637],[149,-630],[156,-628],[172,-632],[208,-589],[180,-538],[178,-530],[179,-517],[132,-469],[54,-532],[-23,-619],[-27,-631],[-187,-815],[-162,-820],[-152,-850],[-227,-965],[398,-1300],[458,-1370],[417,-1442],[422,-1448],[422,-1456],[416,-1462],[406,-1461],[-212,-2560],[-362,-2620]]; // граница на карте
const WAY = [[236, -419, 251, -429], [251, -429, 306.4, -464.6], [306.4, -464.6, 370, -505.5], [370, -505.5, 530.0, -608.3], [530.0, -608.3, 606.8, -655.2], [606.8, -655.2, 728, -750]]; // дорога к автовокзалу: отрезки, по 12.5 м в стороны
const LAND = [[38.3879, -350.2349, -0.8873, 0.4612, [-24, 24, -14, 22]], [774, -765, 0.8414, -0.5404, [-290, 150, -215, 42]], [774, -765, 1, 0, [-45, 178, -10, 498]], [774, -765, 1, 0, [170, 400, 55, 365]]]; const TOWN = [[[-474,306],[-475,277],[-479,248],[-486,219],[-496,191],[-509,165],[-524,140],[-542,116],[-562,94],[-583,74],[-607,57],[-632,42],[-659,29],[-686,19],[-715,12],[-744,8],[-774,6],[-803,8],[-832,12],[-861,19],[-888,29],[-915,42],[-940,57],[-964,74],[-986,94],[-1006,116],[-1023,140],[-1038,165],[-1051,191],[-1061,219],[-1068,248],[-1072,277],[-1074,306],[-1072,336],[-1068,365],[-1061,393],[-1051,421],[-1038,448],[-1023,473],[-1006,496],[-986,518],[-964,538],[-940,556],[-915,571],[-888,583],[-861,593],[-832,600],[-803,605],[-774,606],[-744,605],[-715,600],[-686,593],[-659,583],[-632,571],[-607,556],[-583,538],[-562,518],[-542,496],[-524,473],[-509,448],[-496,421],[-486,393],[-479,365],[-475,336]],[[-162,-820],[-342,-780],[-802,-1500],[-1152,-2020],[-1202,-2150],[-1122,-2290],[-912,-2310],[-362,-2620],[-212,-2560],[458,-1370],[398,-1300],[-227,-965],[-152,-850]]]; // районы: контуры
// повёрнутые прямоугольники района: u0, u1, w0, w1
const OPEN = []; // все проезжие дороги: ехать можно по каждой, с запасом по 8 м от края
let onExam = () => false; // на экзамене край города не держит: полигоны стоят за ним
function keepInside(p) {
  if (onExam()) return;
  for (const [w, e, n, s] of ZONES) if (p.x >= w && p.x <= e && p.z >= n && p.z <= s) return;
  { let inside = false; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [ax, az] = EDGE[j], [bx, bz] = EDGE[i]; if ((az > p.z) !== (bz > p.z) && p.x < (bx - ax) * (p.z - az) / (bz - az) + ax) inside = !inside; } if (inside) return; } // внутри карты ходить и ездить можно везде, мешают только здания
  let best = 1e9, x = p.x, z = p.z;
  for (const [w, e, n, s] of ZONES) { const cx = Math.min(e, Math.max(w, p.x)), cz = Math.min(s, Math.max(n, p.z)), d = Math.hypot(cx - p.x, cz - p.z); if (d < best) { best = d; x = cx; z = cz; } }
  for (const [ox, oz, rx, rz, [u0, u1, w0, w1]] of LAND) { const u = (p.x - ox) * rx + (p.z - oz) * rz, w = -(p.x - ox) * rz + (p.z - oz) * rx, a = Math.min(u1, Math.max(u0, u)), b = Math.min(w1, Math.max(w0, w)), d = Math.hypot(a - u, b - w); if (d < 1e-6) return; if (d < best) { best = d; x = ox + rx * a - rz * b; z = oz + rz * a + rx * b; } }
  for (const t of TOWN) { // внутри района можно везде, снаружи запоминаем ближайший край
    let inside = false; for (let i = 0, j = t.length - 1; i < t.length; j = i++) { const [ax, az] = t[j], [bx, bz] = t[i]; if ((az > p.z) !== (bz > p.z) && p.x < (bx - ax) * (p.z - az) / (bz - az) + ax) inside = !inside; } if (inside) return;
    for (let i = 0, j = t.length - 1; i < t.length; j = i++) { const [ax, az] = t[j], ex = t[i][0] - ax, ez = t[i][1] - az, k = Math.min(1, Math.max(0, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez || 1))), qx = ax + ex * k, qz = az + ez * k, d = Math.hypot(p.x - qx, p.z - qz); if (d < best) { best = d; x = qx; z = qz; } }
  }
  if (!OPEN.length) { for (const [ax, az, bx, bz] of WAY) OPEN.push([ax, az, bx - ax, bz - az, 12.5]); for (const r of plaza.roads) if (!/footway|path|steps|pedestrian/.test(r.kind)) for (let i = 1; i < r.line.length; i++) OPEN.push([...r.line[i - 1], r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1], r.w / 2 + 8]); }
  for (const [ax, az, ex, ez, r] of OPEN) { const t = Math.min(1, Math.max(0, ((p.x - ax) * ex + (p.z - az) * ez) / (ex * ex + ez * ez || 1))), qx = ax + ex * t, qz = az + ez * t, l = Math.hypot(p.x - qx, p.z - qz); if (l <= r) return; if (l - r < best) { best = l - r; const k = r / l; x = qx + (p.x - qx) * k; z = qz + (p.z - qz) * k; } }
  p.x = x; p.z = z;
}
// Скорость, с которой записаны анимации: нужна, чтобы ноги не скользили.
const WALK_CLIP_SPEED = 0.88;
const BACK_SPEED = 1.1;    // назад, лицом вперёд
const BACK_CLIP_SPEED = 1.0;
const RUN_CLIP_SPEED = 5.91;
const TIRED_SPEED = 0.7;   // устал: еле идёт
const TIRED_CLIP_SPEED = 0.6;

const canvas = document.querySelector('#scene');
const loading = document.querySelector('#loading');
// Каждая модель отмечается здесь, когда она скачана и поставлена в игру
const models = []; { const P = THREE.GLTFLoader.prototype, load = P.load; P.load = function (url, ok, progress, bad) { if (/models\/(people|animals|boxer)/.test(url)) return load.call(this, url, ok, progress, bad); models.push(new Promise((end) => load.call(this, url, (g) => { try { ok(g); } finally { end(); } }, progress, (e) => { bad?.(e); end(); }))); }; }
{ const box = document.querySelector('#options'); document.querySelector('#gear').addEventListener('click', () => { box.hidden = false; }); box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('header button')) box.hidden = true; }); }
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
if (CINE) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; }

const SKY = CINE ? 0xd8c8b8 : 0xbaccd9; // цвет неба у горизонта
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(SKY, 25, 110);
const camera = new THREE.PerspectiveCamera(50, 1, 0.06, 420);

// Небо с облаками: рисуется один раз при запуске, дальше это готовая картинка
{
  const sky = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    uniforms: { ground: { value: 0 } },
    fragmentShader: `varying vec3 v; uniform float ground;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a*n(p); p = p*2.03 + 7.; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(v); float y = max(d.y, 0.);
        vec3 c = ${CINE ? 'mix(vec3(.93,.80,.69), vec3(.27,.43,.69), pow(y, .42))' : 'mix(vec3(.73,.80,.85), vec3(.30,.47,.67), pow(y, .55))'};
        vec2 q = d.xz / (y + .12) * 1.5;
        float k = smoothstep(.46, .78, fb(q + fb(q*1.3)*.7));
        c = mix(c, mix(vec3(.70,.73,.77), ${CINE ? 'vec3(1.,.88,.74)' : 'vec3(.97,.96,.93)'}, fb(q*2.+3.)*1.3), k * smoothstep(0., .14, d.y) * .9);
        c = mix(c, vec3(.46,.46,.47), ground * smoothstep(.02, -.06, d.y));
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.);
      }`
  }));
  const target = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  const tmp = new THREE.Scene();
  tmp.add(sky);
  new THREE.CubeCamera(0.1, 50, target).update(renderer, tmp);
  scene.background = target.texture;
  // Те же облака и земля дают мягкий свет и отражения на коже, ткани и молнии
  sky.material.uniforms.ground.value = 1;
  const probe = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 50, probe).update(renderer, tmp);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromCubemap(probe.texture).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose(); probe.dispose();
  sky.geometry.dispose(); sky.material.dispose();
}

// Свет
const ambient = new THREE.HemisphereLight(CINE ? 0xc9d8f7 : 0xdfeaf5, CINE ? 0x776556 : 0x6b6660, 0.75); scene.add(ambient);
const sun = new THREE.DirectionalLight(CINE ? 0xffd29a : 0xfff0dc, CINE ? 3.7 : 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); // тени попроще: телефон меньше греется
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 95 });
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

// Площадь Василе Александри в Бельцах
const plaza = buildSquare(scene), xmas = buildXmas(scene, plaza);
const people = makePeople(scene, plaza), animals = makeAnimals(scene, plaza, people, sound);
const car = makeCar(scene, plaza, keepInside, 24.6, -30.5, 0.75), motor = carSound(car, sound.carLevel); sound.onChange(() => motor.level()); // ВАЗ 2107 рядом с местом старта
const salon = buildSalon(scene, plaza);
const garage = { cars: {}, cur: null, tune: {} }, parked = buildParked(scene, plaza, car, garage);
let driving = false, lookAway = 0, driveYaw = 0;
const HERO_START = [20, 0, -29], START_YAW = 0.35; // середина площади, лицом к театру

// Персонаж
const hero = new THREE.Group();
hero.rotation.order = 'YXZ';
hero.position.set(...HERO_START);
hero.rotation.y = Math.PI + START_YAW; // спиной к камере
const headMats = [];      // голова и волосы: прячем в виде от первого лица
const bones = {};
let face = [];            // сетки лица с морганием и улыбкой
scene.add(hero);
let mixer = null;
// Каждое движение разделено на ноги (таз, поясница, ноги) и верх (грудь, руки, голова):
// так можно идти и одновременно бить руками.
const legs = {}, upper = {};
function splitClips(mixer, clips, legs, upper, idleName) {
  const isUpper = (t) => !/^(Bip01)?[_ ]?(Bip01|Pelvis|Spine|[LR][_ ](Thigh|Calf|Foot|Toe\w*))\./.test(t.name);
  const add = (list, name, clip, tracks) => {
    const a = list[name] = mixer.clipAction(new THREE.AnimationClip(name + (list === legs ? '_legs' : '_upper'), clip.duration, tracks));
    if (/^(Punch|Kick|BackStop|Jump|RunJump|Super|Hit|Fall|Death)/.test(name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    a.play();
    a.setEffectiveWeight(name === idleName ? 1 : 0);
  };
  const track = (clip, bone) => clip.tracks.find((t) => t.name.endsWith(bone + '.quaternion'));
  const at = (t, time, q) => q.fromArray(t.createInterpolant(new Float32Array(4)).evaluate(time));
  const idle = clips.find((c) => c.name === idleName), a = new THREE.Quaternion(), b = new THREE.Quaternion();
  const hips = at(track(idle, 'Pelvis'), 0, new THREE.Quaternion()).multiply(at(track(idle, 'Spine'), 0, b)).invert();
  for (const clip of clips) {
    add(legs, clip.name, clip, clip.tracks.filter((t) => !isUpper(t)));
    const up = clip.tracks.filter(isUpper);
    add(upper, clip.name, clip, up);
    if (!/^(Guard|Punch)/.test(clip.name)) continue;
    // Вариант «на ходу»: поворот таза из удара переносится в грудь, потому что таз занят ходьбой
    const chest = track(clip, 'Spine1').clone(), pelvis = track(clip, 'Pelvis'), spine = track(clip, 'Spine');
    chest.times.forEach((time, i) => {
      a.copy(hips).multiply(at(pelvis, time, b)).multiply(at(spine, time, b)).multiply(b.fromArray(chest.values, i * 4)).toArray(chest.values, i * 4);
    });
    add(upper, clip.name + 'W', clip, up.map((t) => t.name === chest.name ? chest : t));
  }
}
// Все слои одного движения идут по одному времени
const layers = (name) => [legs[name], upper[name], upper[name + 'W']].filter(Boolean);
const setRate = (name, rate) => layers(name).forEach((a) => a.setEffectiveTimeScale(rate));
const restart = (name, time) => layers(name).forEach((a) => { a.reset().play(); a.time = time; });
// Персонажи: тело у каждого своё, движения общие. Герой SNTF только у владельца игры (правило стоит и в базе)
const PERSONS = { sntf: 'SNTF', m1: 'Джинсовка', m2: 'Кепка', m3: 'Футболка', m4: 'Клетчатая рубашка', f1: 'Серая футболка', f2: 'Короткая стрижка' };
let person = '', vip = false, wanted = '', worn = '', eyeRest = []; const bodies = new Map(), loader = new THREE.GLTFLoader();
const fetchGlb = (name) => new Promise((ok, bad) => loader.load(`models/persons/${name}.glb?v=1`, ok, undefined, bad));
const moves = fetchGlb('moves').then((g) => g.animations);
const body = (id) => { if (!bodies.has(id)) { const p = fetchGlb(id); p.catch(() => bodies.delete(id)); bodies.set(id, p); } return bodies.get(id); };
async function wear(id) { // надеть тело персонажа на героя
  wanted = id; const [clips, gltf] = await Promise.all([moves, body(id)]);
  if (wanted !== id || worn === id || driving) return;
  for (const o of [...hero.children]) hero.remove(o);
  for (const o of [legs, upper, bones]) for (const k in o) delete o[k];
  headMats.length = 0; face = []; worn = id; const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (/head|hair/.test(o.material.name)) headMats.push(o.material); if (o.morphTargetDictionary) face.push(o); }
    if (o.isBone) bones[o.name.replace(/^Bip01[_ ]/, '')] = o;
  });
  const tall = root.userData.tall ??= bones.Pelvis.position.y; // ход таза записан в долях высоты
  eyeRest = [bones.LEye, bones.REye].filter(Boolean).map((b) => [b, b.userData.rest ??= b.quaternion.clone()]);
  hero.add(root); mixer = new THREE.AnimationMixer(root);
  splitClips(mixer, clips.map((c) => new THREE.AnimationClip(c.name, c.duration, c.tracks.map((t) => { if (!t.name.endsWith('.position')) return t; const n = t.clone(); n.values = n.values.map((v) => v * tall); return n; }))), legs, upper, 'Idle');
}
{ let first = 'm1'; try { first = JSON.parse(localStorage.getItem('sntf-save'))?.s?.person; } catch { /* память закрыта */ } if (!PERSONS[first]) first = 'm1';
  Promise.all([wear(first), window.gameFiles]).then(ready).then(() => loading.remove(), (err) => { console.error(err); loading.textContent = 'Не загрузилось. Обнови страницу'; }); }

// Управление: клавиатура, кнопки и джойстик
const keys = {};
const CODES = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyF: 'hit', KeyC: 'crouch', KeyE: 'ride', KeyH: 'horn', KeyL: 'lights' };
addEventListener('keydown', (e) => { if (e.target.matches?.('input')) return; if (CODES[e.code]) { if (!e.repeat && !keys[CODES[e.code]]) pressAction(CODES[e.code]); keys[CODES[e.code]] = true; e.preventDefault(); } });
addEventListener('keyup', (e) => { if (CODES[e.code]) keys[CODES[e.code]] = false; });
const buttons = document.querySelectorAll('[data-key]');
// Стрелки и педали: палец можно перевести с одной на другую, не отрывая
document.querySelectorAll('.pad').forEach((pad) => {
  const pair = [...pad.querySelectorAll('[data-key]')]; let id = null;
  const press = (b) => pair.forEach((o) => { keys[o.dataset.key] = o === b; o.classList.toggle('active', o === b); });
  const at = (e) => { const c = pair.map((b) => { const r = b.getBoundingClientRect(); return Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); }); return c[0] <= c[1] ? pair[0] : pair[1]; };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; pad.setPointerCapture(id); press(at(e)); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) press(at(e)); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; press(null); } });
});
buttons.forEach((b) => {
  if (b.closest('.pad')) return;
  const set = (on) => (e) => { e.preventDefault(); if (on && !keys[b.dataset.key]) pressAction(b.dataset.key); keys[b.dataset.key] = on; b.classList.toggle('active', on); };
  b.addEventListener('pointerdown', set(true));
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, set(false));
});
// Джойстик: наклон до края включает бег
const stick = { x: 0, y: 0, id: null };
const stickEl = document.querySelector('#stick'), knob = document.querySelector('#knob');
const rotated = matchMedia('(orientation:portrait) and (pointer:coarse)'); // то же условие, что в index.html
function moveStick(e) {
  const b = stickEl.getBoundingClientRect(), R = b.width * 0.37;
  let x = e.clientX - (b.left + b.width / 2), y = e.clientY - (b.top + b.height / 2);
  if (rotated.matches) [x, y] = [y, -x]; // сцена повёрнута на 90°
  const l = Math.max(1, Math.hypot(x, y) / R);
  stick.x = x / R / l; stick.y = y / R / l;
  knob.style.transform = `translate(${stick.x * R}px, ${stick.y * R}px)`;
}
function dropStick() { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; }
stickEl.addEventListener('pointerdown', (e) => { if (stick.id !== null) return; stick.id = e.pointerId; stickEl.setPointerCapture(e.pointerId); moveStick(e); });
stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) moveStick(e); });
for (const t of ['pointerup', 'pointercancel']) stickEl.addEventListener(t, (e) => { if (e.pointerId === stick.id) dropStick(); });

addEventListener('blur', () => {
  dropStick();
  for (const k in keys) keys[k] = false;
  buttons.forEach((b) => b.classList.remove('active'));
});
addEventListener('contextmenu', (e) => e.preventDefault());

// Камера: один палец поворачивает, два пальца (или колесо мыши) приближают
const VIEWS = [2, 5, 0]; // плечо, издалека, от первого лица (0)
const FIRST = 0.55;      // ближе этого включается вид от первого лица
let yaw = START_YAW, pitch = 0.05, zoom = VIEWS[0], view = 0, px = 0, py = 0, pinch = 0;
const touches = new Map();
const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
function setZoom(z) {
  if (zoom === 0 && z > 0) z = 0.7;
  zoom = z < FIRST ? 0 : Math.min(z, 9);
}
canvas.addEventListener('pointerdown', (e) => {
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  px = e.clientX; py = e.clientY;
  if (touches.size === 2) pinch = gap();
});
canvas.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touches.size === 2) {
    const g = gap();
    if (zoom === 0) { if (g < pinch * 0.85) { setZoom(0.7); pinch = g; } }
    else { setZoom(zoom * pinch / Math.max(g, 1)); pinch = g; }
    return;
  }
  if (touches.size > 2) return;
  let dx = e.clientX - px, dy = e.clientY - py;
  if (rotated.matches) [dx, dy] = [dy, -dx]; // сцена повёрнута на 90°
  if (Math.abs(dx) + Math.abs(dy) > 0.5) lookAway = 1.6; // в машине камера ненадолго слушается пальца
  yaw -= dx * 0.007;
  pitch += dy * 0.005;
  px = e.clientX; py = e.clientY;
});
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => {
  touches.delete(e.pointerId);
  const rest = [...touches.values()][0];
  if (rest) { px = rest.x; py = rest.y; }
});
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (zoom || e.deltaY > 0) setZoom((zoom || 0.7) * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
function nextView() { view = (view + 1) % VIEWS.length; zoom = VIEWS[view]; if (view === 0) pitch = 0.05; }
document.querySelector('#cam').addEventListener('click', nextView);
addEventListener('keydown', (e) => { if (e.code === 'KeyV') nextView(); });

function resize() {
  const { clientWidth: w, clientHeight: h } = canvas.parentElement;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  canvas.parentElement.classList.toggle('small', w < 760);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas.parentElement);
resize();

// Боксёр: спокойно стоит, пока его не тронули, потом дерётся
const dummy = {
  root: new THREE.Group(), mixer: null, legs: {}, upper: {}, weight: {}, weightUp: {}, bones: {},
  state: 'stand', time: 0,        // stand — на ногах, down — лежит, rise — встаёт
  mode: 'calm', far: 0, near: 0,  // calm — спокоен, fight — дерётся
  act: 'none', actTime: 0,        // none, wind (замах), punch, block, tired, hurt
  hp: 100, ko: false, hand: 'L', series: [], landed: false, nextAttack: 1, effort: 0,
  hits: 0, patience: 3, side: 1, sideTime: 2, move: null, shot: 'Hit_Head',
  tilt: new THREE.Vector2(), spin: new THREE.Vector2(), yaw: 0, fly: new THREE.Vector3()
};
const BOXER_START = [19.6, 0, -35.5];
dummy.root.position.set(...BOXER_START);
scene.add(dummy.root);
new THREE.GLTFLoader().load('models/boxer.glb?v=3', (gltf) => {
  gltf.scene.traverse((o) => {
    if (o.isBone) dummy.bones[o.name.replace(/^Bip01[_ ]/, '')] = o;
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
  });
  dummy.root.add(gltf.scene);
  dummy.mixer = new THREE.AnimationMixer(gltf.scene);
  splitClips(dummy.mixer, gltf.animations, dummy.legs, dummy.upper, 'Idle_Loop');
  for (const n in dummy.legs) dummy.weight[n] = n === 'Idle_Loop' ? 1 : 0;
  for (const n in dummy.upper) dummy.weightUp[n] = n === 'Idle_Loop' ? 1 : 0;
}, undefined, (err) => console.error(err));
const boxerLayers = (name) => [dummy.legs[name], dummy.upper[name], dummy.upper[name + 'W']].filter(Boolean);
const boxerRestart = (name, time) => boxerLayers(name).forEach((a) => { a.reset().play(); a.time = time; });
function boxerAct(act) { dummy.act = act; dummy.actTime = 0; dummy.move = null; }

// Удар: запись плюс низкий толчок
function thud(power) {
  try {
    const audio = sound.ctx; if (!audio || audio.state !== 'running') return;
    sound.play(power > 0.5 ? 'hit' : 'soft', 0.35 + power * 0.5);
    const t = audio.currentTime, out = audio.createGain();
    out.gain.setValueAtTime(0.5 * power, t);
    out.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    out.connect(sound.fx);
    const o = audio.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
    o.connect(out); o.start(t); o.stop(t + 0.24);
    const len = Math.floor(audio.sampleRate * 0.05), buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const n = audio.createBufferSource(), f = audio.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 1800;
    n.buffer = buf; n.connect(f); f.connect(out); n.start(t);
  } catch { /* без звука игра тоже работает */ }
}

let slowMo = 0; // замедление после суперудара
let hitStop = 0, shake = 0;
// Невидимый квадрат вокруг противника (половина стороны, метры). Бьёшь внутри — удар достаёт.
const ZONE = 1.5;          // стоя: герой сам подойдёт вплотную
const BODY = 0.05;         // боксёр чуть толще манекена, под которого меряли удары
const ZONE_MOVING = 1;     // на ходу: только рядом
function toDummy() {
  const x = dummy.root.position.x - hero.position.x, z = dummy.root.position.z - hero.position.z;
  return { x, z, d: Math.hypot(x, z), turn: wrap(Math.atan2(x, z) - hero.rotation.y) };
}
function inZone(half) {
  const q = toDummy();
  return dummy.mixer && dummy.state === 'stand' && Math.abs(q.x) <= half && Math.abs(q.z) <= half;
}
function landHit(kind, moving) {
  const q = toDummy();
  if (!inZone(moving ? ZONE_MOVING : ZONE)) return;
  if (zoom === 0 && Math.abs(q.turn) > 1.2) return; // от первого лица надо смотреть на противника
  const power = kind === 'S' ? 2.4 : kind === 'K' ? 1.6 : kind === 'R' ? 1.15 : 0.85, l = Math.max(q.d, 0.01);
  const heavy = /^[KS]/.test(punch.hand);             // нога и суперудар пробивают блок
  const blocked = dummy.act === 'block' && !heavy;
  const damage = kind === 'S' ? 16 : kind === 'K' ? 12 : punch.hand === 'S' ? 6 : kind === 'R' ? 4 : 3;
  dummy.mode = 'fight'; dummy.far = 0; heroHealth.safe = 0;
  dummy.hp = Math.max(0, dummy.hp - damage * (blocked ? 0.15 : 1));
  dummy.spin.x += q.x / l * power * (blocked ? 0.5 : 1.5);
  dummy.spin.y += q.z / l * power * (blocked ? 0.5 : 1.5);
  dummy.yaw = Math.atan2(-q.x, -q.z);
  thud(Math.min(1, power * (blocked ? 0.35 : 0.75)));
  hitStop = kind === 'S' ? 0.14 : kind === 'K' ? 0.09 : blocked ? 0.03 : 0.05;
  if (kind === 'S') { slowMo = 0.5; dummy.fly.set(q.x / l * 3.6, 3.4, q.z / l * 3.6); } // отлетает назад
  else if (punch.hand !== 'S' && !blocked) setRage(rage + 1);
  shake = power * (blocked ? 0.5 : 1);
  if (kind === 'K' || kind === 'S' || dummy.hp <= 0) {
    dummy.state = 'down'; dummy.time = 0; boxerAct('none'); dummy.series = [];
    dummy.ko = dummy.hp <= 0;
    if (dummy.ko) { slowMo = 0.5; earn(50); }
    boxerRestart('Death01', 0);
  } else if (!blocked) {
    // Удар сбивает его замах. Пропустив несколько подряд, он закроется перчатками
    dummy.hits++;
    const wasTired = dummy.act === 'tired';
    if (!wasTired) { boxerAct('hurt'); dummy.series = []; }
    dummy.shot = kind === 'R' ? 'Hit_Head' : 'Hit_Chest';
    boxerRestart(dummy.shot, 0);
  }
}
const rand = (a, b) => a + Math.random() * (b - a);
// Удары боксёра: доворот и расстояние, с которого перчатка достаёт до лица
const BOXER_PUNCH = { L: { clip: 'PunchL', hit: 0.194, end: 0.5, aim: 0.22 }, R: { clip: 'PunchR', hit: 0.271, end: 0.72, aim: -0.064 } };
const BOXER_REACH = 1.24, BOXER_DAMAGE = 10, WIND_UP = 0.36;
function boxerThink(dt) {
  const x = hero.position.x - dummy.root.position.x, z = hero.position.z - dummy.root.position.z, d = Math.max(Math.hypot(x, z), 0.01);
  const face = Math.atan2(x, z);
  const go = (forward, side) => { // вперёд к герою и вбок вокруг него
    const p = dummy.root.position;
    p.x += (x / d * forward + z / d * side) * dt;
    p.z += (z / d * forward - x / d * side) * dt;
    keepInside(p);
  };
  dummy.actTime += dt; dummy.move = null;
  if (heroDown.active || driving) { dummy.mode = 'calm'; boxerAct('none'); return; }
  if (dummy.mode === 'calm') {
    dummy.near = d < 1 ? dummy.near + dt : 0; // подошли вплотную
    if (dummy.near > 0.8) { dummy.mode = 'fight'; dummy.nextAttack = 1; }
    dummy.hp = Math.min(100, dummy.hp + 12 * dt);
    return;
  }
  dummy.far = d > 6 ? dummy.far + dt : 0; // убежали — успокоился
  if (dummy.far > 4) { dummy.mode = 'calm'; dummy.near = 0; boxerAct('none'); return; }
  dummy.yaw = face;
  if (dummy.act === 'hurt') {
    if (dummy.hits >= dummy.patience && dummy.actTime > 0.12) { dummy.hits = 0; dummy.patience = Math.round(rand(2.5, 4.5)); boxerAct('block'); }
    else if (dummy.actTime > 0.42) { boxerAct('none'); dummy.nextAttack = Math.min(dummy.nextAttack, 0.35); }
  } else if (dummy.act === 'block') {
    if (dummy.actTime > 0.95) { boxerAct('none'); dummy.nextAttack = 0; }
  } else if (dummy.act === 'tired') {
    if (dummy.actTime > 2.4) { boxerAct('none'); dummy.hits = 0; dummy.nextAttack = 0.6; }
  } else if (dummy.act === 'wind') {
    dummy.yaw = face - BOXER_PUNCH[dummy.hand].aim;
    if (d > 1.02) go(0.6, 0);
    if (dummy.actTime > WIND_UP) { boxerAct('punch'); dummy.landed = false; boxerRestart(BOXER_PUNCH[dummy.hand].clip, 0.05); }
  } else if (dummy.act === 'punch') {
    const p = BOXER_PUNCH[dummy.hand], t = dummy.legs[p.clip].time;
    dummy.yaw = face - p.aim;
    if (!dummy.landed && t >= p.hit - dt) {
      dummy.landed = true; dummy.effort++;
      // Пригнулся, подпрыгнул или отошёл — мимо
      if (d < BOXER_REACH && crouched < 0.55 && hero.position.y < 0.5) hurtHero(x / d, z / d);
    }
    if (t >= p.end) {
      if (dummy.series.length) { dummy.hand = dummy.series.shift(); boxerAct('wind'); dummy.actTime = WIND_UP - 0.1; }
      else if (dummy.effort >= 5) { dummy.effort = 0; boxerAct('tired'); }
      else { boxerAct('none'); dummy.nextAttack = rand(0.7, 1.7); }
    }
  } else {
    dummy.nextAttack -= dt;
    if (d > 1.45) { go(1.05, 0); dummy.move = 'Walk'; }
    else if (d < 0.8) { go(-0.9, 0); dummy.move = 'Back'; }
    else {
      dummy.sideTime -= dt;
      if (dummy.sideTime < 0) { dummy.sideTime = rand(1.2, 3); dummy.side = -dummy.side; }
      go(0, dummy.side * 0.5); dummy.move = dummy.side > 0 ? 'SideL' : 'SideR';
    }
    if (dummy.nextAttack <= 0 && d < 1.6) {
      dummy.hand = Math.random() < 0.6 ? 'L' : 'R';
      dummy.series = Math.random() < 0.4 ? [dummy.hand === 'L' ? 'R' : 'L'] : [];
      boxerAct('wind');
    }
  }
}
// Здоровье и поражение героя
const heroHealth = { hp: 100, safe: 0, hurt: 0, push: new THREE.Vector2() };
let lowered = 0;
const heroDown = { active: false, time: 0 };
const healthEl = document.querySelector('#health'), hurtEl = document.querySelector('#hurt'), fadeEl = document.querySelector('#fade');
const foeEl = document.querySelector('#foe'), foeBar = foeEl.firstElementChild, moneyEl = document.querySelector('#money'), gainEl = document.querySelector('#gain');
let money = 50;
function earn(sum) {
  money += sum;
  moneyEl.textContent = money.toLocaleString('ru-RU') + ' лей';
  gainEl.textContent = (sum < 0 ? '−' : '+') + Math.abs(sum) + ' лей';
  gainEl.classList.remove('show'); void gainEl.offsetWidth; gainEl.classList.add('show');
}
function hurtHero(dx, dz) {
  if (heroDown.active || (punch.active && punch.hand === 'S')) return; // суперудар не перебить
  heroHealth.hp = Math.max(0, heroHealth.hp - BOXER_DAMAGE);
  heroHealth.safe = 0; heroHealth.hurt = 0.38;
  heroHealth.push.set(dx, dz).multiplyScalar(1.6);
  thud(0.9); shake = 1.3; hitStop = 0.05;
  hurtEl.classList.remove('show'); void hurtEl.offsetWidth; hurtEl.classList.add('show');
  punch.active = false; punch.queued = 0; combo = 0;
  if (heroHealth.hp > 0) { restart('HitHead', 0); return; }
  heroDown.active = true; heroDown.time = 0; slowMo = 0.5;
  setCrouch(false); dropStick(); for (const k in keys) keys[k] = false;
  restart('Fall', 0); setRate('Fall', 1.4);
}
function updateHeroHealth(dt) {
  const h = heroHealth;
  h.safe += dt; h.hurt = Math.max(0, h.hurt - dt);
  if (h.safe > 6 && !heroDown.active) h.hp = Math.min(100, h.hp + 5 * dt); // отдохнул от драки
  healthEl.style.width = h.hp + '%';
  hero.position.x += h.push.x * dt; hero.position.z += h.push.y * dt;
  h.push.multiplyScalar(Math.exp(-9 * dt));
  if (!heroDown.active) return;
  heroDown.time += dt;
  fadeEl.classList.toggle('show', heroDown.time > 1.7 && heroDown.time < 2.9);
  if (heroDown.time > 2.9) { // приходит в себя
    heroDown.active = false; h.hp = 100; h.push.set(0, 0); stamina = 1; tired = false; punch.guard = 0;
    hero.position.set(...HERO_START); hero.rotation.y = Math.PI + START_YAW; yaw = START_YAW; pitch = 0.05;
    dummy.root.position.set(...BOXER_START); dummy.yaw = 0; dummy.mode = 'calm'; dummy.near = 0; dummy.hp = 100; dummy.effort = 0; boxerAct('none');
    for (const w of [weight, weightUp]) for (const n in w) w[n] = n === 'Idle' ? 1 : 0;
  }
}
// Полоска здоровья над боксёром, видна только в драке
const foePos = new THREE.Vector3();
function drawFoeBar() {
  const show = dummy.mixer && dummy.mode === 'fight' && !dummy.ko && !heroDown.active;
  if (show) {
    foePos.copy(dummy.root.position); foePos.y += dummy.state === 'stand' ? 2 : 1.1;
    foePos.project(camera);
    foeEl.style.left = (foePos.x * 50 + 50) + '%'; foeEl.style.top = (50 - foePos.y * 50) + '%';
    foeBar.style.width = dummy.hp + '%';
  }
  foeEl.classList.toggle('show', Boolean(show && foePos.z < 1 && Math.abs(foePos.x) < 1 && Math.abs(foePos.y) < 1));
}
function updateDummy(dt) {
  if (!dummy.mixer) return;
  dummy.time += dt;
  if (dummy.state === 'down' && dummy.time > (dummy.ko ? 5 : 2)) { dummy.state = 'rise'; dummy.time = 0; }
  else if (dummy.state === 'rise' && dummy.time > 1.7) {
    dummy.state = 'stand'; dummy.hits = 0; dummy.effort = 0; dummy.nextAttack = 0.8;
    if (dummy.ko) { dummy.ko = false; dummy.hp = 100; dummy.mode = 'calm'; dummy.near = -2; }
  }
  if (dummy.state === 'stand') boxerThink(dt);
  if (dummy.fly.lengthSq() > 0) {
    const p = dummy.root.position;
    p.addScaledVector(dummy.fly, dt);
    dummy.fly.y -= 11 * dt;
    keepInside(p);
    if (p.y <= 0) { p.y = 0; dummy.fly.set(0, 0, 0); thud(0.8); shake = 0.8; }
  }
  // Пружина: наклон от удара и возврат с покачиванием
  for (const k of ['x', 'y']) {
    dummy.spin[k] += (-70 * dummy.tilt[k] - 5 * dummy.spin[k]) * dt;
    dummy.tilt[k] += dummy.spin[k] * dt;
  }
  const lean = dummy.state === 'stand' ? 1 : 0.25;
  dummy.root.rotation.order = 'XZY';
  dummy.root.rotation.set(dummy.tilt.y * lean, dummy.root.rotation.y + wrap(dummy.yaw - dummy.root.rotation.y) * (1 - Math.exp(-10 * dt)), -dummy.tilt.x * lean);
  plaza.resolve(dummy.root.position);
  car.push(dummy.root.position);
  // Какое движение играть ногам и какое верху
  const d = dummy, fall = d.state !== 'stand';
  const pose = fall ? 'Death01' : d.act === 'hurt' ? d.shot : d.act === 'punch' ? BOXER_PUNCH[d.hand].clip : d.act === 'block' ? 'Block' : d.act === 'tired' ? 'TiredIdle' : d.mode === 'calm' ? 'Idle_Loop' : d.move ?? 'Guard';
  const poseUp = d.move && !fall ? 'GuardW' : pose, rate = fall ? 16 : d.act === 'hurt' ? 26 : d.act === 'punch' ? 24 : 9;
  blend(d.weight, d.legs, pose, rate, dt); blend(d.weightUp, d.upper, poseUp, rate, dt);
  if (fall) boxerLayers('Death01').forEach((a) => {
    const end = a.getClip().duration - 0.002;
    a.setEffectiveTimeScale(0);
    a.time = d.state === 'down' ? Math.min(end, d.time * 1.5) : Math.max(0, end - d.time * 1.4);
  });
  boxerLayers('PunchL').concat(boxerLayers('PunchR')).forEach((a) => a.setEffectiveTimeScale(1.1));
  d.mixer.update(dt);
  // Замах: чуть скручивается и приседает, чтобы удар было видно заранее
  d.wind = THREE.MathUtils.damp(d.wind ?? 0, d.act === 'wind' ? (d.hand === 'L' ? -1 : 1) : 0, 14, dt);
  if (Math.abs(d.wind) > 0.01 && d.bones.Spine1) {
    boxerTurn(d.bones.Spine1, d.wind * 0.42);
  }
}
const btAxis = new THREE.Vector3(), btQ = new THREE.Quaternion(), btQ2 = new THREE.Quaternion();
function boxerTurn(bone, angle) { // поворот кости вокруг вертикали
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(btQ).invert();
  bone.quaternion.premultiply(btQ2.setFromAxisAngle(btAxis.set(0, 1, 0).applyQuaternion(btQ), angle));
}

const NAMES = ['Idle', 'Walk', 'Run', 'Guard', 'PunchL', 'PunchR', 'Kick2', 'Kick3', 'Back', 'BackStop', 'JumpStart', 'JumpLand', 'RunJump', 'Super', 'CrouchIdle', 'CrouchWalk', 'TiredWalk', 'TiredIdle', 'HitHead', 'HitChest', 'Fall'];
const weight = Object.fromEntries(NAMES.map((n) => [n, n === 'Idle' ? 1 : 0]));
const weightUp = { ...weight, GuardW: 0, PunchLW: 0, PunchRW: 0 };
let twist = 0; // поворот груди к противнику на ходу
function blend(weights, list, target, rate, dt) {
  let sum = 0;
  for (const n in weights) { weights[n] = THREE.MathUtils.damp(weights[n], n === target ? 1 : 0, rate, dt); sum += weights[n]; }
  for (const n in weights) list[n].setEffectiveWeight(weights[n] / sum);
}
let wasMovingBack = false, backing = false, backStop = 0; // пятится; сколько ещё доигрывать остановку
let speed = 0, vy = 0, dist = 2, heading = Math.PI + START_YAW, lean = 0;
// Actions are triggered by a new press, not by holding a button.
// Прыжок с места: присед, толчок, приземление. С бега: сразу полёт вперёд. settle — доигрывает приземление.
const jump = { phase: 'ground', time: 0, queued: false, run: false, settle: 0 };
// Комбо: левой, правой — три раза подряд, седьмой удар ногой: в одном комбо двойной, в следующем с разворота. Потом герой держит стойку.
// Секунды внутри клипа: start — откуда начать, hit — момент попадания, chain — когда можно следующий удар, end — конец.
const PUNCH = {
  // aim — куда в этот момент приходит кулак или стопа: угол от взгляда героя и расстояние до середины противника
  L: { clip: 'PunchL', start: 0.06, hit: 0.194, aim: [[0.22, 0.99]], chain: 0.36, end: 0.62 },
  R: { clip: 'PunchR', start: 0.08, hit: 0.271, aim: [[-0.064, 0.95]], chain: 0.60, end: 0.88 },
  // Двойной: early — первое, лёгкое попадание, hit — второе, сбивает с ног
  K2: { clip: 'Kick2', start: 0.04, early: [0.517], hit: 0.74, aim: [[0.61, 1.35], [0.765, 1.16]], chain: 1.25, end: 1.45 },
  K3: { clip: 'Kick3', start: 0.04, hit: 0.86, aim: [[0.303, 0.98]], chain: 1.22, end: 1.42 },
  // Суперудар: три размашистых и последний сверху
  S: { clip: 'Super', start: 0.1, early: [0.483, 1.055, 1.79], hit: 2.59, aim: [[0.45, 1.3], [0.45, 0.78], [-0.77, 1.39], [-0.02, 1.22]], chain: 3.2, end: 3.3, rate: 1.35 }
};
// Выносливость: бег, прыжки и удары её тратят, потом она восстанавливается. Полная — линия на экране прячется.
const STAMINA_ON = false; // усталость пока выключена, true — вернуть
const STAMINA = { run: 0.12, jump: 0.12, punch: 0.035, kick: 0.08, super: 0.2, rest: 0.6, fill: 0.2, ready: 0.45 };
let stamina = 1, restIn = 0, tired = false, breath = 0;
const staminaEl = document.querySelector('#stamina'), staminaBar = staminaEl.firstElementChild;
function spend(value) {
  if (!STAMINA_ON) return;
  stamina = Math.max(0, stamina - value);
  restIn = STAMINA.rest;
  if (stamina === 0) tired = true; // бежать нельзя, пока не отдохнёт
}
function updateStamina(running, dt) {
  if (running) spend(STAMINA.run * dt);
  else if (restIn > 0) restIn -= dt;
  else stamina = Math.min(1, stamina + STAMINA.fill * dt);
  if (stamina > STAMINA.ready) tired = false;
  breath = THREE.MathUtils.damp(breath, tired ? 1 : THREE.MathUtils.clamp((0.6 - stamina) / 0.6, 0, 1) * 0.7, 3, dt);
  staminaBar.style.transform = `scaleX(${stamina.toFixed(3)})`;
  staminaEl.classList.toggle('show', stamina < 0.995);
  staminaEl.classList.toggle('half', stamina <= 0.6 && stamina > 0.3);
  staminaEl.classList.toggle('low', stamina <= 0.3);
}
// Приседание: кнопка включает и выключает. Бег, прыжок и удар поднимают героя.
let crouch = false, crouched = 0; // crouched — плавно от 0 до 1, для камеры
const crouchButton = document.querySelector('#crouch');
function setCrouch(on) { crouch = on; crouchButton.classList.toggle('on', on); }
const CROUCH_SPEED = 0.95, CROUCH_CLIP_SPEED = 0.76;
const PUNCH_RATE = 1.15; // насколько быстрее оригинала
const GUARD_TIME = 2;    // сколько секунд держать стойку после удара
const COMBO = 'LRLRLRK';  // K — удар ногой, какой именно, решает nextPunch
const COMBO_PAUSE = 0.7;  // если не бить дольше, комбо начинается сначала
let combo = 0;            // сколько ударов серии уже сделано
let special = 'K3'; // последний спецудар; первым будет двойной
// Ярость: каждое попадание заполняет кольцо вокруг кнопки удара. Полное — следующий удар рядом с противником будет суперударом.
const RAGE_FULL = 12;
let rage = 0;
const rageRing = document.querySelector('#rage'), hitButton = document.querySelector('#hit');
function setRage(value) {
  rage = Math.min(RAGE_FULL, value);
  rageRing.style.strokeDashoffset = 1 - rage / RAGE_FULL;
  rageRing.style.opacity = rage ? 1 : 0;
  hitButton.classList.toggle('full', rage === RAGE_FULL);
}
const punch = { rate: 1, wait: 0, early: 0, active: false, hand: 'L', queued: 0, guard: 0, landed: true };
function nextPunch() {
  let hand = COMBO[combo];
  combo = (combo + 1) % COMBO.length;
  if (rage === RAGE_FULL && inZone(ZONE)) { hand = 'S'; combo = punch.queued = 0; setRage(0); }
  if (hand === 'K') hand = special = special === 'K2' ? 'K3' : 'K2';
  punch.rate = (PUNCH[hand].rate ?? PUNCH_RATE) * (tired ? 0.75 : 1); // уставший бьёт медленнее
  spend(hand === 'S' ? STAMINA.super : hand[0] === 'K' ? STAMINA.kick : STAMINA.punch);
  setCrouch(false);
  punch.hand = hand; punch.active = true; punch.guard = GUARD_TIME; punch.landed = false; punch.early = 0;
  punch.wait = 0.45; // не дольше этого ждать, пока герой подойдёт вплотную
  restart(PUNCH[hand].clip, PUNCH[hand].start); sound.play('swish', /^[KS]/.test(hand) ? 0.5 : 0.3, /^[KS]/.test(hand) ? 0.85 : 1.15);
}
function pressAction(key) {
  if (key === 'ride') return ride();
  if (key === 'lights' && driving) { car.lights = !car.lights; lightsButton.classList.toggle('on', car.lights); return; }
  if (driving) return;
  if (heroDown.active) return;
  if (key === 'crouch' && jump.phase === 'ground' && !punch.active) setCrouch(!crouch);
  if (key === 'jump' && jump.phase === 'ground') { setCrouch(false); spend(STAMINA.jump); jump.queued = true; punch.active = false; punch.queued = punch.guard = 0; }
  if (key !== 'hit' || !mixer || jump.phase !== 'ground') return;
  if (weapons?.armed) return weapons.attack();
  if (punch.active && punch.hand === 'S') return;
  if (punch.active) punch.queued = Math.min(combo ? COMBO.length - combo : 1, punch.queued + 1);
  else {
    if (punch.guard < GUARD_TIME - COMBO_PAUSE) combo = 0;
    nextPunch();
  }
}
// Оружие: пока только по ссылке ?weapons=1
function aimWeapon(range) { // герой смотрит туда же, куда камера; если боксёр рядом с прицелом, доворачивается к нему
  setCrouch(false);
  hero.rotation.y = heading = yaw + Math.PI;
  const t = toDummy();
  if (dummy.mixer && dummy.state === 'stand' && t.d < range && Math.abs(t.turn) < 0.6) hero.rotation.y = heading = hero.rotation.y + t.turn;
}
function batHit() { punch.hand = 'K2'; landHit('K', false); } // бита сбивает с ног, как удар ногой
function shootDummy() {
  const q = toDummy();
  if (!dummy.mixer || dummy.state !== 'stand' || q.d > 18 || Math.abs(q.turn) > 0.2) return;
  const l = Math.max(q.d, 0.01);
  dummy.mode = 'fight'; dummy.far = 0; heroHealth.safe = 0;
  dummy.hp = Math.max(0, dummy.hp - 18);
  dummy.spin.x += q.x / l * 1.4; dummy.spin.y += q.z / l * 1.4; dummy.yaw = Math.atan2(-q.x, -q.z);
  thud(0.6);
  if (dummy.hp <= 0) { dummy.state = 'down'; dummy.time = 0; boxerAct('none'); dummy.series = []; dummy.ko = true; slowMo = 0.5; earn(50); boxerRestart('Death01', 0); }
  else { boxerAct('hurt'); dummy.series = []; dummy.shot = 'Hit_Chest'; boxerRestart(dummy.shot, 0); }
}
const weapons = new URLSearchParams(location.search).get('weapons') === '1' ? makeWeapons({
  hero, bones, sound, gameEl: document.querySelector('#game'), aim: aimWeapon, batHit, shot: shootDummy,
  canUse: () => !driving && !courier.riding && !heroDown.active && !punch.active
}) : null;

// Apply an additive rotation in character-space, after the base motion is sampled.
const motionAxis = new THREE.Vector3(), motionParent = new THREE.Quaternion(), motionQuat = new THREE.Quaternion();
function motionBone(name, axis, angle) {
  const bone = bones[name]; if (!bone || Math.abs(angle) < 0.0001) return;
  motionAxis.set(axis[0], axis[1], axis[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), hero.rotation.y);
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(motionParent).invert();
  motionAxis.applyQuaternion(motionParent).normalize();
  bone.quaternion.premultiply(motionQuat.setFromAxisAngle(motionAxis, angle));
  bone.updateWorldMatrix(false, true);
}
function animateActions(running) {
  if (Math.abs(twist) > 0.001) { motionBone('Spine1', [0,1,0], twist * 0.5); motionBone('Spine2', [0,1,0], twist * 0.5); }
  // Тяжёлое дыхание: чем меньше сил, тем заметнее поднимаются грудь и плечи
  if (breath > 0.01 && !punch.active) {
    const wave = Math.sin(clock * 7.5) * breath;
    motionBone('Spine2', [1,0,0], -0.045 * wave);
    motionBone('L_Clavicle', [0,0,1], 0.05 * wave);
    motionBone('R_Clavicle', [0,0,1], -0.05 * wave);
  }
}

const headPos = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Живость: взгляд, моргание, микродвижения глаз
let neck = 0.35, lookY = 0, lookX = 0, eyeX = 0, eyeY = 0, nextEye = 1, nextBlink = 2, blink = 0, smile = 0, clock = 0;
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ax = new THREE.Vector3();
function turnBone(bone, ay, axr) {
  if (!bone) return;
  bone.parent.getWorldQuaternion(qa).invert();
  bone.quaternion.premultiply(qb.setFromAxisAngle(ax.set(0, 1, 0).applyQuaternion(qa), ay));
  if (axr) bone.quaternion.premultiply(qb.setFromAxisAngle(ax.set(Math.cos(hero.rotation.y), 0, -Math.sin(hero.rotation.y)).applyQuaternion(qa), axr));
}
function alive(dt) {
  clock += dt;
  const rel = wrap(yaw + Math.PI - hero.rotation.y - twist), toCam = wrap(yaw - hero.rotation.y - twist);
  let ty = 0, tx = 0;
  if (Math.abs(rel) < 1.7) { ty = THREE.MathUtils.clamp(rel, -1, 1); tx = THREE.MathUtils.clamp(pitch, -0.4, 0.4); }
  else if (Math.abs(toCam) < 1.2 && dist < 3.5) { ty = toCam; tx = THREE.MathUtils.clamp(-pitch, -0.35, 0.35); }
  if (zoom === 0) tx = 0;
  lookY = THREE.MathUtils.damp(lookY, ty, 5, dt);
  lookX = THREE.MathUtils.damp(lookX, tx, 5, dt);
  hero.updateMatrixWorld(true);
  // К шее привязаны плечи, поэтому во время удара она не поворачивается за камерой, иначе кулак уходит вбок
  neck = THREE.MathUtils.damp(neck, punch.active ? 0 : 0.35, 30, dt);
  turnBone(bones.Neck, lookY * neck, lookX * neck);
  bones.Neck?.updateMatrixWorld(true);
  turnBone(bones.Head, lookY * 0.4, lookX * 0.45);
  bones.Head?.updateMatrixWorld(true);
  if (clock > nextEye) { nextEye = clock + 0.6 + Math.random() * 2.2; eyeX = (Math.random() - 0.5) * 0.22; eyeY = (Math.random() - 0.5) * 0.08; }
  for (const [b, q] of eyeRest) b.quaternion.copy(q);
  turnBone(bones.LEye, eyeX + lookY * 0.15, eyeY);
  turnBone(bones.REye, eyeX + lookY * 0.15, eyeY);
  if (clock > nextBlink) { blink = 1; nextBlink = clock + 1.8 + Math.random() * 3.5; }
  blink = Math.max(0, blink - dt / 0.17);
  smile = THREE.MathUtils.damp(smile, Math.abs(toCam) < 0.6 && dist < 1.4 ? 0.35 : 0, 2, dt);
  for (const f of face) {
    const m = f.morphTargetInfluences, d = f.morphTargetDictionary;
    m[d.Blink] = Math.sin(blink * Math.PI);
    m[d.Smile] = smile;
  }
}
// Машина: сесть, ехать, выйти
const lightsButton = document.querySelector('#lights'), exitButton = document.querySelector('#exit');
const rideButton = document.querySelector('#ride'), speedEl = document.querySelector('#speed'), gameEl = document.querySelector('#game');
const canRide = () => !driving && !courier.riding && !heroDown.active && !punch.active && jump.phase === 'ground' && Math.hypot(hero.position.x - car.position.x, hero.position.z - car.position.z) < 3.4;
// Герой сидит за рулём: поза собрана поворотом костей из спокойной стойки
const seat = new THREE.Group(); let seated = null; car.root.add(seat);
function sitDown() {
  hero.visible = false; if (!mixer) return;
  blend(weight, legs, 'Idle', 1e3, 1); blend(weightUp, upper, 'Idle', 1e3, 1); mixer.update(0);
  hero.position.set(0, 0, 0); hero.rotation.set(0, 0, 0); hero.updateMatrixWorld(true);
  for (const [n, a] of SIT) motionBone(n, a[0], a[1]);
  seated = hero.children.find((o) => o.getObjectByName(bones.Pelvis.name)); seat.add(seated); seat.position.set(...SEAT); seat.scale.setScalar(0.9); for (const m of headMats) m.colorWrite = m.depthWrite = true;
}
function standUp() { hero.visible = true; if (seated) { hero.add(seated); seated = null; } }
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const SEAT = [0.36, -0.81, -0.17];
const SIT = [['Spine', [X, -0.16]], ['L_Thigh', [X, -1.42]], ['R_Thigh', [X, -1.42]], ['L_Calf', [X, 0.95]], ['R_Calf', [X, 0.95]], ['L_UpperArm', [X, -1.0]], ['R_UpperArm', [X, -1.0]], ['L_Forearm', [X, -0.62]], ['R_Forearm', [X, -0.62]], ['L_UpperArm', [Y, -0.12]], ['R_UpperArm', [Y, 0.12]], ['Neck', [X, 0.14]]];
let steerKey = 0;
// Панель приборов: спидометр в круге, слева бензин, справа здоровье машины
const gauge = (() => {
  const q = (s) => document.querySelector(s), level = (v) => v > 0.6 ? '#4ee07a' : v > 0.3 ? '#ffc83d' : '#ff5a5f'; let was = '';
  const show = (arc, icon, v) => { arc.setAttribute('stroke-dasharray', `${v * 100} 100`); arc.setAttribute('stroke', level(v)); icon.setAttribute('stroke', level(v)); };
  return () => {
    const f = car.fuel / car.tank, h = car.health;
    speedEl.textContent = Math.round(Math.abs(car.speed) * 3.6);
    const now = [Math.ceil(f * 100), h, Math.abs(car.speed) < 3].join(); if (now === was) return; was = now;
    show(q('#fuelarc'), q('#fuelicon'), f); show(q('#hull'), q('#hullicon'), h);
  };
})();
// Ручник (P) стоит над тормозом, «выйти» — под скоростью и только когда машина полностью стоит
const handButton = document.querySelector('#hand'), brakeButton = document.querySelector('#brake');
function swapExit() {
  exitButton.hidden = !(driving && Math.abs(car.speed) < 0.5);
  if (!driving || handButton.offsetParent === null) return;
  const b = brakeButton.getBoundingClientRect(), o = handButton.offsetParent.getBoundingClientRect();
  const left = `${Math.round(b.left + b.width / 2 - o.left - handButton.offsetWidth / 2)}px`, top = `${Math.round(b.top + b.height / 2 - 52 - o.top - handButton.offsetHeight / 2)}px`;
  if (handButton.style.left !== left || handButton.style.top !== top) Object.assign(handButton.style, { left, top, right: 'auto', bottom: 'auto' });
}
function ride() {
  if (driving) {
    if (Math.abs(car.speed) > 3) return; // на ходу не выйти
    // Сначала водительская дверь, потом остальные стороны: туда, где свободно
    const spot = new THREE.Vector3();
    for (const [u, f] of [[1.45, 0], [-1.45, 0], [0, -2.95], [0, 2.45]]) {
      const [x, z] = car.place(u, f); spot.set(x, 0, z); plaza.resolve(spot); keepInside(spot); car.push(spot);
      if (Math.hypot(spot.x - x, spot.z - z) < 0.3) break;
    }
    standUp(); hero.position.copy(spot); hero.rotation.y = car.heading; heading = car.heading; speed = 0;
    driving = car.driven = false; motor.stop(); zoom = VIEWS[view]; sound.play('dooropen', 0.8); setTimeout(() => sound.play('doorclose', 0.8), 650);
  } else {
    if (!canRide()) return;
    setCrouch(false); punch.guard = 0; driving = car.driven = true; sitDown(); motor.start(); sound.play('doorclose', 0.9); lookAway = 0; pitch = 0.22; dist = 4;
  }
  dropStick(); for (const k in keys) keys[k] = false;
  gameEl.classList.toggle('driving', driving);
}
function drive(dt) {
  // Стрелки плавные: коротко нажал — чуть повернул, держишь — поворачивает сильнее
  const key = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), rate = key ? (key * steerKey < 0 ? (NEWDRIVE ? 5 : 7) : (NEWDRIVE ? 1.8 : 2.6)) : (NEWDRIVE ? 4 : 6);
  steerKey += THREE.MathUtils.clamp(key - steerKey, -rate * dt, rate * dt);
  car.update(dt, { gas: keys.gas || keys.up ? 1 : 0, brake: keys.brake || keys.down ? 1 : 0, steer: steerKey, turn: key, hand: keys.hand || keys.jump });
  motor.horn(Boolean(driving && keys.horn));
  motor.update(dt);
  if (!driving) return;
  if (car.crash > 2.5) shake = Math.min(2.5, car.crash * 0.25);
  hero.position.set(car.position.x, 0, car.position.z); hero.rotation.y = car.heading; heading = car.heading;
  gauge();
  if (mixer) updateHeroHealth(dt);
  lookAway -= dt;
  const hood = zoom === 0, behind = car.heading + Math.PI;
  if (hood || lookAway < 0) { yaw += wrap(behind - yaw) * (1 - Math.exp(-(hood ? 30 : 3.2) * dt)); pitch = THREE.MathUtils.damp(pitch, hood ? 0.03 : 0.22, 3, dt); }
  pitch = THREE.MathUtils.clamp(pitch, -0.05, 1.1);
  const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp;
  if (hood) {
    camera.position.set(0, 0.72, 0.62).applyQuaternion(car.root.quaternion).add(car.position);
    camera.lookAt(camera.position.x - dx, camera.position.y - dy, camera.position.z - dz);
  } else {
    dist = THREE.MathUtils.damp(dist, (zoom > 3 ? 8 : 6.3) + Math.abs(car.speed) * 0.07, 4, dt);
    const tx = car.position.x, tz = car.position.z, ty = 1.15, reach = Math.max(2.6, dist * plaza.view(tx, tz, tx + dx * dist, tz + dz * dist));
    camera.position.set(tx + dx * reach, Math.max(0.4, ty + dy * reach), tz + dz * reach);
    camera.lookAt(tx, ty, tz); camera.rotateX(-0.085); // машина выше панели
  }
  finishFrame();
}
const fx = CINE ? makeFx({ scene, camera, car, winter: WINTER }) : null;
function finishFrame() {
  if (shake > 0.01) {
    camera.position.x += (Math.random() - 0.5) * 0.035 * shake;
    camera.position.y += (Math.random() - 0.5) * 0.035 * shake;
  }
  const sx = Math.round(hero.position.x / 4) * 4, sz = Math.round(hero.position.z / 4) * 4;
  sun.position.set(sx + (CINE ? 30 : 22), CINE ? 30 : 42, sz + 19); sun.target.position.set(sx, 0, sz);
}
function update(dt) {
  let side = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + stick.x;
  let ahead = (keys.up ? 1 : 0) - (keys.down ? 1 : 0) - stick.y;
  const push = Math.hypot(stick.x, stick.y);
  if (Math.hypot(side, ahead) < 0.15 || heroDown.active) side = ahead = 0;
  if (mixer) updateHeroHealth(dt);
  const kicking = punch.active && /^[KS]/.test(punch.hand); // ногой и суперударом бьёт только стоя
  const moving = mixer && !kicking && (side || ahead);
  const fighting = punch.active || punch.guard > GUARD_TIME - COMBO_PAUSE; // бьёт или только что ударил
  const riding = courier.riding;
  const running = !riding && moving && !fighting && !tired && (keys.run || push > 0.9);
  if (running && jump.phase === 'ground') setCrouch(false);
  if (mixer) updateStamina(running && jump.phase === 'ground', dt);
  crouched = THREE.MathUtils.damp(crouched, crouch ? 1 : 0, 8, dt);
  const first = zoom === 0;
  const pace = moving && fighting ? 0.85 : 1;
  if (moving) heading = yaw + Math.PI + Math.atan2(-side, ahead); // направление от камеры: «вверх» всегда от зрителя
  // Идёт и бьёт рядом с противником: грудь к нему, ноги куда ведёт джойстик
  const foe = toDummy(), foeDir = Math.atan2(foe.x, foe.z);
  const circling = moving && fighting && !first && inZone(ZONE);
  // Джойстик вниз не до края — герой пятится. До края — разворачивается и бежит.
  const wasBacking = backing;
  if (circling) backing = Math.abs(wrap(heading - foeDir)) > (backing ? 1.4 : 1.75);
  else if (moving) backing = !running && ahead < 0 && Math.abs(side) < -ahead * (backing ? 1.2 : 0.8);
  if (backing !== wasBacking && !fighting) speed = 0;
  if (moving || punch.active || jump.phase !== 'ground' || jump.queued) backStop = 0;
  else if (backing && wasMovingBack && !crouch) { backStop = 0.75; restart('BackStop', 0.35); }
  wasMovingBack = moving && backing;
  backStop = Math.max(0, backStop - dt);
  if (riding) speed = THREE.MathUtils.damp(speed, moving ? courier.FAST * Math.min(1, push || 1) : 0, moving ? 1.3 : 3, dt); else
  speed = THREE.MathUtils.damp(speed, moving ? (running ? RUN_SPEED * (stamina < 0.3 ? 0.82 : 1) : (crouch ? CROUCH_SPEED : backing ? BACK_SPEED : tired ? TIRED_SPEED : WALK_SPEED) * pace) : 0, jump.phase === 'air' && !moving ? 1 : 9, dt); // в полёте разгон сохраняется

  let turn = 0, twistTo = 0;
  if (moving && !first) {
    let face = heading + (backing ? Math.PI : 0);
    if (circling) {
      const off = wrap(foeDir - face);
      face += THREE.MathUtils.clamp(off, -0.45, 0.45);
      twistTo = THREE.MathUtils.clamp(wrap(foeDir - face - (punch.active ? PUNCH[punch.hand].aim[0][0] : 0)), -1.3, 1.3);
    }
    turn = wrap(face - hero.rotation.y);
    hero.rotation.y += turn * (1 - Math.exp((riding ? -3.5 : -11) * dt));
  }
  twist = THREE.MathUtils.damp(twist, twistTo, 24, dt);
  if (first && punch.active && !moving) yaw = hero.rotation.y - Math.PI;
  if (first) hero.rotation.y = yaw + Math.PI; // от первого лица тело смотрит туда же, куда вы
  lean = THREE.MathUtils.damp(lean, THREE.MathUtils.clamp(-turn * 0.5, -0.16, 0.16) * speed / RUN_SPEED, 7, dt);
  hero.rotation.z = lean;
  if (speed > 0.02) {
    const dir = first || (moving && fighting) ? heading : hero.rotation.y + (backing ? Math.PI : 0);
    hero.position.x += Math.sin(dir) * speed * dt;
    hero.position.z += Math.cos(dir) * speed * dt;
    keepInside(hero.position);
  }

  const bx = hero.position.x, bz = hero.position.z;
  plaza.resolve(hero.position); // стены, деревья, фонари и лавки
  if (riding && speed > 6 && Math.hypot(hero.position.x - bx, hero.position.z - bz) > 0.08) { courier.crash(); speed = 2; }
  if (hero.position.y < 0.5) car.push(hero.position);

  // Прыжок: подготовка, полёт и мягкое приземление.
  if (riding) jump.queued = false;
  if (jump.queued && mixer && jump.phase === 'ground') {
    jump.run = running; jump.time = 0; jump.settle = 0;
    if (running) { jump.phase = 'air'; vy = JUMP_SPEED; restart('RunJump', 0.1); setRate('RunJump', 1); }
    else { jump.phase = 'prepare'; restart('JumpStart', 0); setRate('JumpStart', 1); }
  }
  jump.queued = false;
  jump.time += dt;
  if (jump.phase === 'prepare' && jump.time >= 0.14) { jump.phase = 'air'; jump.time = 0; vy = JUMP_SPEED; }
  if (jump.phase === 'air') {
    hero.position.y += vy * dt; vy -= GRAVITY * dt;
    if (hero.position.y <= 0) { hero.position.y = 0; vy = 0; jump.phase = 'land'; jump.time = 0; jump.settle = jump.run ? 0.35 : 0.6; if (!jump.run) { restart('JumpLand', 0.08); setRate('JumpLand', 1.25); } }
  } else if (jump.phase === 'land' && jump.time >= 0.24) { jump.phase = 'ground'; jump.time = 0; }
  const air = jump.phase === 'air';
  if (!air) jump.settle = Math.max(0, jump.settle - dt);
  const jumpClip = air || jump.phase === 'prepare' ? (jump.run ? 'RunJump' : 'JumpStart')
    : jump.settle > (moving ? (jump.run ? 0.2 : 0.42) : 0) ? (jump.run ? 'RunJump' : 'JumpLand') : null;
  // Сквозь стоящего манекена пройти нельзя
  const near0 = toDummy();
  if (dummy.mixer && dummy.state !== 'down' && (!punch.active || moving) && near0.d < (fighting ? 0.7 : 0.55)) {
    const gap = fighting ? 0.7 : 0.55;
    const l = Math.max(near0.d, 0.001);
    hero.position.x -= near0.x / l * (gap - near0.d);
    hero.position.z -= near0.z / l * (gap - near0.d);
  }
  let closing = false; // подбегает к противнику перед ударом
  if (punch.active) {
    const p = PUNCH[punch.hand], q = toDummy();
    // Целится не корпусом, а кулаком или стопой: доворот и расстояние свои для каждого удара
    const [aimTurn, aimDist] = p.aim[Math.min(punch.early, p.aim.length - 1)];
    const turnLeft = wrap(q.turn - (first ? 0 : aimTurn)), gap = q.d - (moving ? aimDist - 0.19 : aimDist) - BODY; // на ходу рука достаёт чуть меньше
    const near = inZone(ZONE), approach = (k, back, ahead) => {
      const step = THREE.MathUtils.clamp(gap * (1 - Math.exp(-k * dt)), -back * dt, ahead * dt) / Math.max(q.d, 0.01);
      hero.position.x += q.x * step;
      hero.position.z += q.z * step;
    };
    if (!moving && near) {
      // Герой сам поворачивается к противнику и подходит на расстояние удара
      if (!punch.landed) {
        hero.rotation.y += turnLeft * (1 - Math.exp(-20 * dt));
        approach(20, 4, 5);
      }
      punch.wait -= dt;
      if (Math.abs(gap) < 0.12 && Math.abs(turnLeft) < 0.25) punch.wait = 0;
      closing = punch.wait > 0 && gap > 0.25;
    } else {
      punch.wait = 0;
      // На ходу слегка подтягивается, чтобы кулак достал
      if (moving && near && !punch.landed) approach(16, 2.5, 2.5);
    }
    setRate(p.clip, punch.wait > 0 ? 0 : punch.rate);
    const t = legs[p.clip].time, ahead = punch.rate * dt;
    // Заминка должна застать кулак ровно в точке касания, а не на кадр позже
    const freezeAt = (time) => layers(p.clip).forEach((a) => { a.time = time - ahead; });
    if (p.early && t + ahead >= p.early[punch.early]) { freezeAt(p.early[punch.early]); punch.early++; landHit('R', moving); }
    if (!punch.landed && t + ahead >= p.hit) { freezeAt(p.hit); punch.landed = true; landHit(punch.hand[0], moving); }
    if (punch.queued && t >= p.chain) { punch.queued--; nextPunch(); }
    else if (t >= p.end) punch.active = false;
  } else punch.guard = moving && !fighting ? 0 : Math.max(0, punch.guard - dt);

  if (mixer) {
    const hit = punch.active ? PUNCH[punch.hand].clip : null;
    const step = riding ? 'Idle' : running ? 'Run' : crouch ? 'CrouchWalk' : backing ? 'Back' : tired && !fighting ? 'TiredWalk' : 'Walk';
    const target = heroDown.active ? 'Fall' : heroHealth.hurt > 0 && !hit && !moving && !jumpClip ? 'HitHead' : hit && !moving ? (closing ? 'Run' : hit) : jumpClip ? jumpClip : moving ? step : backStop > 0 ? 'BackStop' : crouch ? 'CrouchIdle' : punch.guard > 0 ? 'Guard' : tired ? 'TiredIdle' : 'Idle';
    const targetUp = heroDown.active ? 'Fall' : heroHealth.hurt > 0 && !hit && !jumpClip ? 'HitHead' : hit ? (moving ? hit + 'W' : hit) : moving && fighting && !jumpClip ? 'GuardW' : target;
    blend(weight, legs, target, hit && !moving ? 32 : jumpClip ? 18 : target === 'Idle' ? 6 : 10, dt);
    blend(weightUp, upper, targetUp, hit ? 32 : jumpClip ? 18 : targetUp === 'Idle' ? 6 : 10, dt);
    const back = first && ahead < -0.3 ? -1 : 1; // пятится, если идти назад от первого лица
    setRate('TiredWalk', TIRED_SPEED / TIRED_CLIP_SPEED);
    setRate('CrouchWalk', (backing ? -1 : 1) * CROUCH_SPEED / CROUCH_CLIP_SPEED);
    setRate('Walk', pace * WALK_SPEED / WALK_CLIP_SPEED);
    setRate('Back', pace * BACK_SPEED / BACK_CLIP_SPEED);
    setRate('Run', back * (stamina < 0.3 ? 0.82 : 1) * RUN_SPEED / RUN_CLIP_SPEED);
    emote.restore();
    courier.restore();
    weapons?.restore();
    snow.restore();
    mixer.update(dt);
    weapons?.pose(dt);
    animateActions(running);
    alive(dt);
    snow.pose();
    courier.pose();
    emote.pose();
  }

  pitch = THREE.MathUtils.clamp(pitch, first ? -1.2 : -0.35, first ? 1.2 : 1.1);
  const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp;
  for (const m of headMats) m.colorWrite = m.depthWrite = !first;
  if (first) {
    dist = 0.7;
    // В бою камера следует за головой, иначе плечо и воротник закрывают обзор
    const fight = Math.min(1, 1 - weightUp.Idle - weightUp.Walk - weightUp.Run - weightUp.Back - weightUp.BackStop);
    const out = running ? 0.26 : 0.15, fx = Math.sin(hero.rotation.y), fz = Math.cos(hero.rotation.y);
    if (bones.Head) bones.Head.getWorldPosition(headPos).sub(hero.position); else headPos.set(0, 1.58, 0);
    const mix = THREE.MathUtils.lerp;
    const ex = hero.position.x + mix(fx * out, headPos.x + fx * 0.09, fight);
    const ey = hero.position.y + mix(1.68, headPos.y + 0.12, fight);
    const ez = hero.position.z + mix(fz * out, headPos.z + fz * 0.09, fight);
    camera.position.set(ex, ey, ez);
    camera.lookAt(ex - dx, ey - dy, ez - dz);
  } else {
    // Вблизи камера смотрит на лицо, на средней дистанции стоит у правого плеча, на бегу отъезжает
    dist = THREE.MathUtils.damp(dist, heroDown.active ? Math.max(zoom, 3.6) : zoom * (running ? 1.4 : moving ? 1.15 : 1), 5, dt);
    lowered = THREE.MathUtils.damp(lowered, heroDown.active ? 1 : 0, 4, dt); // упал — камера смотрит вниз
    const near = THREE.MathUtils.smoothstep(dist, 0.8, 1.9), far = THREE.MathUtils.smoothstep(dist, 2.5, 6);
    const off = 0.48 * near * (1 - 0.6 * far);
    const tx = hero.position.x + Math.cos(yaw) * off, tz = hero.position.z - Math.sin(yaw) * off;
    const ty = 1.65 - 0.15 * near - 0.3 * far - 0.5 * crouched - 0.8 * lowered + hero.position.y * 0.5;
    const reach = dist * plaza.view(tx, tz, tx + dx * dist, tz + dz * dist); // у стены камера подъезжает ближе
    camera.position.set(tx + dx * reach, Math.max(0.15, ty + dy * reach), tz + dz * reach);
    camera.lookAt(tx, ty, tz);
  }
  if (shake > 0.01) {
    shake *= Math.exp(-11 * dt);
    camera.position.x += (Math.random() - 0.5) * 0.035 * shake;
    camera.position.y += (Math.random() - 0.5) * 0.035 * shake;
  }
  // Солнце переезжает шагами по 4 м, иначе края теней дрожат на ходу
  const sx = Math.round(hero.position.x / 4) * 4, sz = Math.round(hero.position.z / 4) * 4;
  sun.position.set(sx + 22, 42, sz + 19);
  sun.target.position.set(sx, 0, sz);
}

// Мини-карта: площадь сверху, рамка показывает край
const map = document.querySelector('#map').getContext('2d');
const quests = makeQuests({ scene, plaza, hero, sound, spine: () => bones.Spine2, onTalk(on) { gameEl.classList.toggle('menu-open', on); dropStick(); for (const k in keys) keys[k] = false; }, onChange() { account.save(); },
  playerName() { const n = document.querySelector('#who').textContent; return n.includes('_') ? n.split('_')[0] : ''; },
  pay(sum) { money += sum; moneyEl.textContent = money.toLocaleString('ru-RU') + ' лей'; } });
const taxi = makeTaxi({ scene, plaza, parks, hero, car, sound, earn, keepInside, onChange() { account.save(); }, allowed: () => school.licensed() && !school.on });
// Своя метка: касание по большой карте, путь по дорогам; повторное касание или приезд убирают
let pin = null, pinNodes = null;
const pinPath = () => { pinNodes ??= graph(plaza.roads); const p = driving ? car.position : hero.position; return roadRoute(pinNodes, p.x, p.z, pin.x, pin.z)?.points ?? null; };
function setPin(x, z, near) { pin = pin && Math.hypot(pin.x - x, pin.z - z) < near ? null : { x, z, way: null, t: performance.now() }; if (pin) pin.way = pinPath(); }
function way() {
  if (taxi.route || courier.route || school?.route || !pin) return taxi.route ?? courier.route ?? school?.route ?? null;
  const p = driving ? car.position : hero.position; if (Math.hypot(p.x - pin.x, p.z - pin.z) < 10) return (pin = null);
  if (performance.now() - pin.t > 2000) { pin.t = performance.now(); pin.way = pinPath(); }
  return pin.way;
}
const marks = () => [...quests.marks(), ...snow.marks(), ...gas.marks(), ...taxi.marks(), ...courier.marks(), ...(pin ? [{ x: pin.x, z: pin.z, color: '#e0334a', name: 'Моя метка' }] : [])];
const schools = buildSchools(scene, plaza); plaza.places.push(...schools); // автошколы на домах и на карте
let schoolNodes = null;
const school = makeSchool({ scene, plaza, places: schools, hero, car, sound, money: () => money, roadRoute: (a, b) => roadRoute(schoolNodes ??= graph(plaza.roads), a[0], a[1], b[0], b[1]).points, pay: (sum) => earn(sum), isDriver: () => taxi.get().trips > 0,
  onMenu(on) { gameEl.classList.toggle('menu-open', on); dropStick(); for (const k in keys) keys[k] = false; }, onChange() { account.save(); } });
onExam = () => school.on;
const gas = makeGas({ car, sound, money: () => money, pay: earn, onChange() { account.save(); } });
// Одна кнопка на все действия: говорить, взять снегоуборщик, такси, автошкола, сесть в машину. Свои кнопки скрыты, но решают, что сейчас можно
const useButton = document.createElement('button'), useText = document.createElement('span'); useButton.id = 'use'; useButton.className = 'hud'; useButton.hidden = true;
useButton.innerHTML = '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>';
useButton.append(useText); document.querySelector('#taxiinfo').parentElement.append(useButton);
{ const style = document.createElement('style'); style.textContent = `#talk,#snowbtn,#schoolbtn,#taxibtn,#gasbtn,#ride{visibility:hidden!important;pointer-events:none!important}
  #use{position:absolute;right:calc(52px + var(--r));bottom:calc(128px + var(--b));z-index:47;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;pointer-events:auto;color:#fff;background:#0c0e128c;border:0}
  #use .wheel{display:none}#use.door .wheel{display:block}#use.door .hand,#use.door span{display:none}
  #use.door,.driving #use.door{right:auto;bottom:auto;width:46px;height:46px;margin:-52px 0 0 -23px;background:#f4f5f7ee;color:#14161c}
  #use.door:after{content:'';position:absolute;top:44px;left:50%;margin-left:-7px;border:7px solid transparent;border-top-color:#f4f5f7ee;border-bottom:0}
  #hand{opacity:.7}#hand.active{opacity:1}
  #exit{left:calc(50% - 17px)!important;right:auto!important;top:auto!important;bottom:calc(2px + var(--b))!important;width:34px!important;height:34px!important;background:#14321fee!important;border:2px solid #5fe68c!important;color:#5fe68c;filter:none;z-index:48}#exit svg{width:18px;height:18px}#exit[hidden]{display:none}
  #hit,#jump,#crouch,#cam,#menu .round{scale:.76;border-color:transparent!important}
  #use span{position:absolute;right:56px;top:50%;transform:translateY(-50%);white-space:nowrap;padding:5px 10px;border-radius:10px;background:#141216b3;font:600 13px Inter,Roboto,sans-serif;pointer-events:none}
  .driving #use{bottom:auto;top:calc(160px + var(--t));right:calc(14px + var(--r))}#use[hidden]{display:none}.menu-open #use,.flying #use{visibility:hidden}`; document.head.append(style); }
let useTarget = null;
const doorSpot = new THREE.Vector3(), handIcon = useButton.firstElementChild, wheelIcon = handIcon.cloneNode(false);
wheelIcon.innerHTML = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 12h7M14 12h7M12 14v7"/>'; wheelIcon.classList.add('wheel'); handIcon.classList.add('hand'); useButton.prepend(wheelIcon);
function updateUse() {
  useTarget = ['#talk', '#snowbtn', '#gasbtn', '#schoolbtn', '#taxibtn', '#courierbtn', '#dancebtn', '#sitbtn', '#salonbtn', '#tunebtn'].map((id) => document.querySelector(id)).find((b) => b && !b.hidden) ?? (!driving && canRide() ? 'ride' : null);
  useButton.hidden = !useTarget; useButton.classList.toggle('door', useTarget === 'ride'); if (useTarget !== 'ride') useButton.style.left = useButton.style.top = '';
  if (!useTarget) return;
  if (useTarget === 'ride') { // значок руля висит прямо у водительской двери
    const [x, z] = car.place(0.95, 0), p = doorSpot.set(x, 1.15, z).project(camera), w = gameEl.clientWidth, h = gameEl.clientHeight, seen = p.z < 1;
    useButton.style.left = `${Math.round(seen ? THREE.MathUtils.clamp((p.x + 1) / 2 * w, 60, w - 60) : w / 2)}px`; useButton.style.top = `${Math.round(seen ? THREE.MathUtils.clamp((1 - p.y) / 2 * h, 70, h - 90) : h / 2)}px`;
  }
  const text = useTarget === 'ride' ? 'Сесть в машину' : useTarget.textContent.replace('▶', '').trim(); if (useText.textContent !== text) useText.textContent = text;
}
useButton.addEventListener('pointerdown', (e) => { e.preventDefault(); if (useTarget === 'ride') ride(); else useTarget?.click(); });
const courier = makeCourier({ scene, plaza, hero, bones, sound, earn, keepInside, allowed: () => !taxi.on && !school.on });
const grandmas = makeGrandmas({ scene, plaza, sound }), holes = makeHoles(scene, plaza);
const emote = makeEmote({ hero, bones, benches: plaza.benches, allowed: () => !driving && !courier.riding && !heroDown.active && !punch.active && jump.phase === 'ground' });
const shop = makeShop({ money: () => money, pay: earn, garage, onBuy() { account.save(); },
  onMenu(on) { gameEl.classList.toggle('menu-open', on); dropStick(); for (const k in keys) keys[k] = false; } });
const tuning = makeTuning(scene, plaza, { car, garage, money: () => money, pay: earn, onSave() { account.save(); },
  onMenu(on) { gameEl.classList.toggle('menu-open', on); dropStick(); for (const k in keys) keys[k] = false; } });
const snow = makeSnow({ scene, plaza, hero, sound, pay: earn, bones, onChange() { account.save(); } });
// видимая граница: аура там, где дальше не пускает. На экзамене убрана
const fence = new THREE.Group(); scene.add(fence);
{ const cells = new Map(), add = (x, z, a) => { const key = Math.floor(x / 200) + ':' + Math.floor(z / 200); if (!cells.has(key)) cells.set(key, []); cells.get(key).push([x, z, a, 2.5]); };
  for (let i = 0; i < FENCE.length; i += 3) add(FENCE[i], FENCE[i + 1], FENCE[i + 2]);
  for (const list of cells.values()) fence.add(auraWall(list)); }
const cityMap = bigMap({ plaza, marks, path: way, onTap: setPin, edge: EDGE, hero, car, rotated, onToggle(on) { gameEl.classList.toggle('menu-open', on); dropStick(); for (const k in keys) keys[k] = false; } });
function drawMap() {
  const S = 232, path = way(), k = path ? 1.5 : 3; // точек на метр; с заказом карта показывает дальше
  map.setTransform(1, 0, 0, 1, 0, 0);
  map.clearRect(0, 0, S, S);
  map.fillStyle = '#15171cd9';
  map.fillRect(0, 0, S, S);
  map.translate(S / 2, S / 2);
  map.rotate(yaw);
  map.translate(-hero.position.x * k, -hero.position.z * k);
  map.fillStyle = '#4a4e57';
  const border = () => { map.beginPath(); for (const [x, z] of EDGE) map.lineTo(x * k, z * k); map.closePath(); };
  border(); map.fill();
  plaza.draw(map, k, hero.position.x, hero.position.z);
  map.strokeStyle = '#d5d8dd';
  map.lineWidth = 4;
  border(); map.stroke();
  if (!driving) { map.save(); map.translate(car.position.x * k, car.position.z * k); map.rotate(-car.heading); map.fillStyle = '#e0452f'; map.fillRect(-3, -7, 6, 14); map.restore(); }
  map.fillStyle = '#ffc83d'; // манекен
  map.beginPath(); map.arc(dummy.root.position.x * k, dummy.root.position.z * k, 8, 0, Math.PI * 2); map.fill();
  if (path) { map.strokeStyle = '#ffd34d'; map.lineWidth = 11; map.lineCap = 'round'; map.lineJoin = 'round'; map.beginPath(); for (const [x, z] of path) map.lineTo(x * k, z * k); map.stroke(); }
  for (const m of marks()) { let x = m.x - hero.position.x, z = m.z - hero.position.z; const l = Math.max(Math.abs(x), Math.abs(z)) * k / 100; if (l > 1) { if (!m.name) continue; x /= l; z /= l; } map.fillStyle = m.color; map.strokeStyle = '#fff'; map.lineWidth = 3; map.beginPath(); map.arc((hero.position.x + x) * k, (hero.position.z + z) * k, 9, 0, 7); map.fill(); map.stroke(); }
  map.translate(hero.position.x * k, hero.position.z * k);
  map.rotate(Math.PI - hero.rotation.y);
  map.fillStyle = '#fff';
  map.beginPath(); map.moveTo(0, -18); map.lineTo(14, 16); map.lineTo(0, 8); map.lineTo(-14, 16); map.fill();
}

// Что сохраняется: деньги, место героя и машины, вид камеры. Бензин и поломки начнут сохраняться, когда появится заправка
let wasDriving = false;
// ?test=1: посмотреть сервис. Сразу в BMW в круге, деньги пробные, ничего не сохраняется
const demo = new URLSearchParams(location.search).has('test');
const okNum = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
const toTaxi = new URLSearchParams(location.search).has('taxi'), toCourier = new URLSearchParams(location.search).has('courier'), toCars = new URLSearchParams(location.search).has('cars'); const toSalon = new URLSearchParams(location.search).has('salon'), toService = new URLSearchParams(location.search).get('service'); const toSnow = new URLSearchParams(location.search).has('snow'), toSchool = new URLSearchParams(location.search).has('school'); const schoolNo = new URLSearchParams(location.search).get('school'); let showing = null; // запоминаем сразу: вход стирает хвост ссылки
const account = startAccount({
  begin() { inMenu = false; sound.town(); quests.start(); if (demo && !driving) {
      const site = SITES[toService === '2' ? 1 : 0], ox = Math.round(Math.sin(site.turn)), x = site.at[0] + ox * 0.5, z = site.at[1];
      money = 50000; earn(0); car.use(4); car.restore(x, z, Math.atan2(-ox, 0)); hero.position.set(x, 0, z + 1.6); ride();
    } if (toCars && !driving) { // все три такси в ряд: к какой подошёл, ту и водишь
      showing = [null, null, null]; const d = taxi.show(1); hero.position.set(d.hero[0], 0, d.hero[1]); hero.rotation.y = heading = d.heading + Math.PI; yaw = d.heading; car.taxi(0); car.restore(...taxi.show(0).spot, d.heading);
    } if (toSalon && !driving) { hero.position.set(SALON[0], 0, SALON[1] + 17); hero.rotation.y = heading = Math.PI; yaw = 0; } if (toService && !driving && !demo) { const site = SITES[toService === '2' ? 1 : 0], [sx, sz] = site.at, ox = Math.round(Math.sin(site.turn)), face = Math.atan2(-ox, 0); car.restore(sx + ox * 12, sz, face); hero.position.set(sx + ox * 12, 0, sz + 2.2); hero.rotation.y = heading = face; yaw = face - Math.PI; } if (toSchool && !driving) { const [sx, sz] = schools[schoolNo === '2' ? 1 : 0]; hero.position.set(sx, 0, sz); } if (toCourier && !driving) { const d = courier.door(); hero.position.set(d.x, 0, d.z); hero.rotation.y = heading = d.heading; yaw = d.heading + Math.PI; } if (toSnow && !driving) { const d = snow.door(); hero.position.set(d.x, 0, d.z); hero.rotation.y = heading = d.heading; yaw = d.heading + Math.PI; } if (toTaxi && !toCars && !driving) { const d = taxi.door(); hero.position.set(d.x, 0, d.z); hero.rotation.y = heading = d.heading; yaw = d.heading + Math.PI; } if (wasDriving) { let left = 60; const back = setInterval(() => { if (driving || !wasDriving || --left < 0) { clearInterval(back); wasDriving = false; return; } if (mixer && !pick && !gameEl.classList.contains('menu-open') && canRide()) ride(); }, 200); } }, person: () => person, driving: () => driving, pick: openPick,
  setVip(v) { vip = v; flyRow.hidden = !vip; if (!vip) land(); if (!vip && person === 'sntf') person = ''; },
  get() {
    if (demo) return null;
    const [hx, hz] = driving ? car.place(1.45, 0) : [hero.position.x, hero.position.z], n = (v) => Math.round(v * 100) / 100;
    return { v: 1, money, hero: [hx, hz, hero.rotation.y].map(n), car: (taxi.home ?? school.home ? [(taxi.home ?? school.home).x, (taxi.home ?? school.home).z, (taxi.home ?? school.home).heading] : [car.position.x, car.position.z, car.heading]).map(n), view, ...((driving && !taxi.on || wasDriving) && { ride: 1 }), ...(person && { person }), quests: quests.get(), taxi: taxi.get(), school: school.get(), snow: snow.get(), garage, fuel: n(car.fuel) };
  },
  set(s) {
    if (demo) return;
    wasDriving = Boolean(s.ride);
    quests.set(s.quests); taxi.set(s.taxi); school.set(s.school); snow.set(s.snow); for (const [id, c] of Object.entries(s.garage?.cars ?? {})) if (['vaz2107', 'e34', 'eclass', 'astra', 'logan', 'superb'].includes(id) && (c === null || /^#[0-9a-f]{6}$/.test(c))) garage.cars[id] = c; if (garage.cars[s.garage?.cur] !== undefined) garage.cur = s.garage.cur; for (let n = 0; n < 6; n++) if (/^#[0-9a-f]{6}$/.test(s.garage?.paint?.[n])) (garage.paint ??= {})[n] = s.garage.paint[n]; for (let n = 0; n < 6; n++) if (s.garage?.tune?.[n]) garage.tune[n] = cleanTune(s.garage.tune[n]); for (let n = 0; n < 6; n++) if (s.garage?.own?.[n]) (garage.own ??= {})[n] = cleanTune(s.garage.own[n]); if (okNum(s.fuel, 0, 39)) car.fuel = s.fuel;
    if (PERSONS[s.person] && (s.person !== 'sntf' || vip) && !driving) { person = s.person; wear(person).catch(console.warn); }
    if (okNum(s.money, 0, 1e9)) { money = Math.round(s.money); moneyEl.textContent = money.toLocaleString('ru-RU') + ' лей'; }
    if (okNum(s.view, 0, VIEWS.length - 1)) { view = Math.round(s.view); zoom = VIEWS[view]; }
    if (driving || taxi.on || school.on) return;
    if (s.car?.every((v) => okNum(v, -4000, 4000))) { const p = new THREE.Vector3(s.car[0], 0, s.car[1]); keepInside(p); car.restore(p.x, p.z, s.car[2]); }
    if (s.hero?.every((v) => okNum(v, -4000, 4000))) { const p = new THREE.Vector3(s.hero[0], 0, s.hero[1]); keepInside(p); plaza.resolve(p); car.push(p); hero.position.copy(p); hero.rotation.y = heading = s.hero[2]; yaw = s.hero[2] + Math.PI; }
  }
});

// Выбор персонажа: он стоит на площади перед театром, пальцем его можно крутить
const pickEl = document.querySelector('#pick'), facesEl = document.querySelector('#faces'), pickName = document.querySelector('#pickname'), pickOk = document.querySelector('#picked'), spin = document.querySelector('#spin');
let pick = null, turnTo = 0;
function openPick(done) {
  if (driving) return;
  pick = { done, id: person || (vip ? 'sntf' : 'm1'), pos: hero.position.clone(), rot: hero.rotation.y, yaw, pitch, zoom };
  hero.position.set(...HERO_START); hero.rotation.y = heading = turnTo = START_YAW; yaw = START_YAW; pitch = 0; zoom = VIEWS[0];
  const ids = Object.keys(PERSONS).filter((k) => k !== 'sntf' || vip); facesEl.classList.toggle('four', ids.length > 6);
  facesEl.replaceChildren(...ids.map((k) => { const b = document.createElement('button'), i = new Image(); b.dataset.id = k; b.setAttribute('aria-label', PERSONS[k]); fileUrl(`faces/${k}.webp?v=1`).then((u) => { i.src = u; i.onload = () => URL.revokeObjectURL(u); }, () => {}); i.alt = ''; b.append(i); b.addEventListener('click', () => tryOn(k)); return b; }));
  pickEl.hidden = false; gameEl.classList.add('menu-open'); tryOn(pick.id);
}
async function tryOn(id) {
  pick.id = id; pickName.textContent = PERSONS[id]; for (const b of facesEl.children) b.setAttribute('aria-pressed', b.dataset.id === id);
  pickOk.disabled = true; pickOk.textContent = 'Загружаю…';
  try { await wear(id); } catch { if (pick?.id === id) { pickName.textContent = 'Нет связи, нажми ещё раз'; pickOk.textContent = 'Готово'; } return; }
  if (pick?.id === id) { pickOk.disabled = false; pickOk.textContent = 'Готово'; }
}
pickOk.addEventListener('click', () => {
  if (!pick) return; const p = pick; pick = null; person = p.id; pickEl.hidden = true; gameEl.classList.remove('menu-open');
  hero.position.copy(p.pos); hero.rotation.y = p.rot; yaw = p.yaw; heading = p.rot; pitch = p.pitch; zoom = p.zoom;
  for (const [k, g] of bodies) if (k !== person) { bodies.delete(k); g.then(({ scene: o }) => o.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); m.skeleton?.dispose(); for (const t of Object.values(m.material)) if (t?.isTexture) t.dispose(); m.material.dispose(); }), () => {}); }
  p.done();
});
{ let id = null, at = 0; spin.addEventListener('pointerdown', (e) => { id = e.pointerId; spin.setPointerCapture(id); at = rotated.matches ? e.clientY : e.clientX; });
  spin.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const v = rotated.matches ? e.clientY : e.clientX; turnTo += (v - at) * 0.012; at = v; });
  for (const t of ['pointerup', 'pointercancel']) spin.addEventListener(t, (e) => { if (e.pointerId === id) id = null; }); }
function pickCamera() {
  hero.rotation.y = heading = turnTo; const s = Math.sin(START_YAW), c = Math.cos(START_YAW), [x, , z] = HERO_START, wide = Math.min(0.85, camera.aspect * 0.4);
  camera.position.set(x + s * 2.7 + c * wide, 1.15, z + c * 2.7 - s * wide); camera.lookAt(x + c * wide, 0.93, z - s * wide);
}

// Шаг слышен, когда стопа опустилась на землю, поэтому звук совпадает с любым движением
const feet = ['L_Toe0', 'R_Toe0'].map((n) => ({ n, low: 9, up: false })), footPos = new THREE.Vector3(); let wasAir = false;
function footsteps() {
  const air = hero.position.y > 0.02; if (wasAir && !air) sound.play('step', 1, 0.8); wasAir = air;
  for (const f of feet) {
    const bone = bones[f.n]; if (!bone) continue; const y = bone.getWorldPosition(footPos).y - hero.position.y;
    f.low = Math.min(y, f.low + 0.0006); if (y > f.low + 0.05) f.up = true;
    else if (f.up && y < f.low + 0.022) { f.up = false; if (!air && speed > 0.25 && !heroDown.active) sound.play('step', Math.min(1, 0.3 + speed * 0.13) * (crouch ? 0.45 : 1)); }
  }
}

// День и ночь по общим для всех часам: 2 секунды — минута в игре, сутки 48 минут. Темнеет с 17 до 18, светает с 6 до 7. В настройках можно оставить что-то одно
const clockEl = document.querySelector('#clock'), FOG_DAY = new THREE.Color(SKY), FOG_NIGHT = new THREE.Color(0x0b0e18), SUN = new THREE.Color(CINE ? 0xffd29a : 0xfff0dc), MOON = new THREE.Color(0x8ea8e0); let night = -1, clockText = '', timeMode = 'auto';
try { timeMode = localStorage.getItem('sntf-time') || 'auto'; } catch { /* память закрыта */ }
const timeButtons = [...document.querySelectorAll('[data-time]')], showTime = () => timeButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.time === timeMode));
for (const b of timeButtons) b.addEventListener('click', () => { timeMode = b.dataset.time; showTime(); try { localStorage.setItem('sntf-time', timeMode); } catch { /* память закрыта */ } }); showTime();
function daylight(dt) {
  const m = Math.floor(Date.now() / 2000) % 1440, h = (Date.now() / 120000) % 24, auto = h >= 18 || h < 6 ? 1 : h < 7 ? 7 - h : h < 17 ? 0 : h - 17;
  const text = timeMode === 'auto' ? `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` : ''; if (text !== clockText) { clockText = text; clockEl.textContent = text; }
  const goal = timeMode === 'day' ? 0 : timeMode === 'night' ? 1 : auto; const v = night < 0 ? goal : night + Math.max(-dt * 0.5, Math.min(dt * 0.5, goal - night)); if (v === night) return; night = v;
  const k = v * v * (3 - 2 * v), mix = THREE.MathUtils.lerp; scene.backgroundIntensity = mix(1, 0.035, k); scene.environmentIntensity = mix(0.75, 0.06, k); ambient.intensity = mix(0.75, 0.24, k); sun.intensity = mix(CINE ? 3.7 : 3, 0.22, k); sun.color.copy(SUN).lerp(MOON, k); scene.fog.color.copy(FOG_DAY).lerp(FOG_NIGHT, k);
  const lit = plaza.materials.shopname; if (lit) { lit.emissive.set(0xffffff); lit.emissiveMap = lit.map; lit.emissiveIntensity = 0.75 * k; } xmas.night(k);
}

// Всё скачано: ставим модели, готовим материалы и картинки, чтобы в игре ничего не появлялось и не дёргалось
async function ready() {
  const rest = () => new Promise((ok) => setTimeout(ok, 0)); window.loadShow(0.91); await Promise.all(models); window.loadShow(0.94); await rest();
  try {
    await Promise.race([renderer.compileAsync(scene, camera), new Promise((ok) => setTimeout(ok, 8000))]); window.loadShow(0.96); await rest();
    const pics = new Set(); scene.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image && !v.isRenderTargetTexture) pics.add(v); });
    let k = 0; for (const t of pics) { renderer.initTexture(t); if (++k % 6 === 0) { window.loadShow(0.96 + 0.03 * k / pics.size); await rest(); } }
    // один скрытый кадр, где видно сразу всё: телефон заранее получает и людей, и дальние дома
    const was = [], dark = new Set(); scene.traverse((o) => { if (o.isLight) { let p = o, on = true; while (p) { on &&= p.visible; p = p.parent; } if (!on) dark.add(o); } was.push([o, o.visible, o.frustumCulled]); });
    for (const [o] of was) { o.visible = !dark.has(o); o.frustumCulled = false; } try { renderer.render(scene, camera); } finally { for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } }
  } catch (e) { console.warn(e); }
  window.loadShow(1); warm = 20; await rest();
}
// Полёт: свободная камера для съёмки, только у владельца игры. Герой стоит на месте, на экране ничего нет
const flyRow = document.querySelector('#flyrow'), flyEl = document.querySelector('#fly'), flyBar = document.querySelector('#flybar'), FLY_SPEED = { slow: 3, mid: 10, fast: 32 };
const fly = { on: false, pos: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, pitch: 0, toYaw: 0, toPitch: 0, move: null, look: null, x: 0, y: 0, speed: 'mid', zoom: 0, tap: 0, hide: 0, at: { x: 0, z: 0, soar: true } };
const flyDir = new THREE.Vector3();
function shadows(size) { const c = sun.shadow.camera; Object.assign(c, { left: -size, right: size, top: size, bottom: -size }); c.updateProjectionMatrix(); }
const flyShow = () => flyBar.classList.add('on'), flyHide = () => flyBar.classList.remove('on'); document.querySelector('#flyhide').addEventListener('click', flyHide);
function takeOff() {
  if (fly.on || !vip || inMenu || pick) return; camera.getWorldDirection(flyDir); fly.on = true; fly.pos.copy(camera.position); fly.v.set(0, 0, 0); fly.yaw = fly.toYaw = Math.atan2(-flyDir.x, -flyDir.z); fly.pitch = fly.toPitch = Math.asin(flyDir.y);
  fly.zoom = zoom; if (!driving && zoom === 0) zoom = VIEWS[0]; dropStick(); for (const k in keys) keys[k] = false; document.querySelector('#options').hidden = true; flyEl.hidden = false; gameEl.classList.add('flying'); shadows(55); flyShow();
}
function land() { if (!fly.on) return; fly.on = false; fly.move = fly.look = null; fly.x = fly.y = 0; if (!driving) zoom = fly.zoom; flyEl.hidden = true; gameEl.classList.remove('flying'); shadows(24); scene.fog.near = 25; scene.fog.far = 110; }
document.querySelector('#flygo').addEventListener('click', takeOff); document.querySelector('#flyend').addEventListener('click', land);
const flyKeys = [...flyBar.querySelectorAll('[data-fly]')], flyMark = () => flyKeys.forEach((b) => b.setAttribute('aria-pressed', b.dataset.fly === fly.speed)); flyMark();
for (const b of flyKeys) b.addEventListener('click', () => { fly.speed = b.dataset.fly; flyMark(); });
{ // левая половина экрана двигает, правая поворачивает, два быстрых касания показывают кнопки
  const pad = document.querySelector('#flypad'), side = (e) => { const r = pad.getBoundingClientRect(); return rotated.matches ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; };
  pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); if (e.timeStamp - fly.tap < 380 && Math.hypot(e.clientX - fly.tx, e.clientY - fly.ty) < 45) flyShow(); fly.tap = fly.move || fly.look ? 0 : e.timeStamp; fly.tx = e.clientX; fly.ty = e.clientY; // два касания в одно место, а не двумя пальцами
   
    if (side(e) < 0.5) { if (!fly.move) fly.move = { id: e.pointerId, x: e.clientX, y: e.clientY }; } else if (!fly.look) fly.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  pad.addEventListener('pointermove', (e) => {
    const m = fly.move, l = fly.look, turn = (dx, dy) => rotated.matches ? [dy, -dx] : [dx, dy];
    if (m?.id === e.pointerId) { const [x, y] = turn(e.clientX - m.x, e.clientY - m.y), n = Math.max(60, Math.hypot(x, y)); fly.x = x / n; fly.y = -y / n; }
    if (l?.id === e.pointerId) { const [dx, dy] = turn(e.clientX - l.x, e.clientY - l.y); l.x = e.clientX; l.y = e.clientY; fly.toYaw -= dx * 0.0045; fly.toPitch = THREE.MathUtils.clamp(fly.toPitch - dy * 0.0035, -1.5, 1.3); }
  });
  for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, (e) => { if (fly.move?.id === e.pointerId) { fly.move = null; fly.x = fly.y = 0; } if (fly.look?.id === e.pointerId) fly.look = null; });
}
function flight(dt) {
  const ease = 1 - Math.exp(-7 * dt); fly.yaw += (fly.toYaw - fly.yaw) * ease; fly.pitch += (fly.toPitch - fly.pitch) * ease;
  const cp = Math.cos(fly.pitch), f = [-Math.sin(fly.yaw) * cp, Math.sin(fly.pitch), -Math.cos(fly.yaw) * cp], push = Math.min(1, Math.hypot(fly.x, fly.y)), v = FLY_SPEED[fly.speed] * push;
  flyDir.set((f[0] * fly.y + Math.cos(fly.yaw) * fly.x) * v, f[1] * fly.y * v, (f[2] * fly.y - Math.sin(fly.yaw) * fly.x) * v); fly.v.lerp(flyDir, 1 - Math.exp(-3 * dt)); // разгон и остановка плавные
  const p = fly.pos.addScaledVector(fly.v, dt); p.x = THREE.MathUtils.clamp(p.x, -1350, 1250); p.z = THREE.MathUtils.clamp(p.z, -2750, 680); p.y = THREE.MathUtils.clamp(p.y, 0.35, 110);
  camera.position.copy(p); camera.lookAt(p.x + f[0], p.y + f[1], p.z + f[2]); camera.updateMatrixWorld();
  const l = Math.hypot(f[0], f[2]) || 1, ahead = Math.min(45, 6 + p.y * 1.4); fly.at.x = p.x + f[0] / l * ahead; fly.at.z = p.z + f[2] / l * ahead; fly.at.soar = p.y > 3; // люди и тени там, куда смотрит камера
  scene.fog.near = 60; scene.fog.far = 300; const sx = Math.round(fly.at.x / 4) * 4, sz = Math.round(fly.at.z / 4) * 4; sun.position.set(sx + 22, 42, sz + 19); sun.target.position.set(sx, 0, sz);
}
let inMenu = true, warm = 0; // под картинкой входа город рисуется несколько кадров для разогрева, потом телефон отдыхает
let last = performance.now();
// Меньше нагрев: около 45 кадров вместо всех, что даёт экран. Если телефон всё равно не успевает, убавляем качество сами
const perf = { period: 100, gaps: [], raw: 0, turn: 0, level: 0, from: 0, frames: 0, slow: 0 };
function frameDue(now) {
  const gap = now - perf.raw; perf.raw = now;
  if (gap > 500) { perf.gaps.length = 0; perf.from = 0; return true; } // игра была свёрнута
  if (perf.gaps.push(gap) === 40) { perf.period = Math.max(5, Math.min(perf.period, perf.gaps.sort((a, b) => a - b)[20])); perf.gaps.length = 0; }
  const hz = perf.period > 50 ? 60 : 1000 / perf.period, every = Math.max(1, Math.round(hz / (perf.level > 0 ? 30 : 45))); // каждый N-й кадр экрана, чтобы шло ровно
  if (++perf.turn < every) return false;
  perf.turn = 0;
  if (loading.isConnected || inMenu) { perf.from = 0; return true; }
  if (!perf.from) { perf.from = now; perf.frames = 0; }
  perf.frames++;
  if (now - perf.from > 5000) {
    perf.slow = perf.frames * 1000 / (now - perf.from) < hz / every * 0.75 ? perf.slow + 1 : 0; perf.from = 0;
    if (perf.slow >= 2 && perf.level < 2) { perf.slow = 0; if (++perf.level === 2) sun.castShadow = false; } // чёткость не трогаем: сначала 30 кадров, потом без теней
  }
  return true;
}
renderer.setAnimationLoop((now) => {
  if (!frameDue(now)) return;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (loading.isConnected || inMenu && !pick && ++warm > 30) return;
  if (document.querySelector('#shop:not([hidden])')) return; // салон закрывает весь экран: город за ним не рисуем
  // Короткая заминка в момент попадания делает удар весомее
  const slow = hitStop > 0 ? 0.08 : slowMo > 0 ? 0.3 : 1;
  if (hitStop <= 0) slowMo = Math.max(0, slowMo - dt);
  hitStop = Math.max(0, hitStop - dt);
  updateDummy(dt * slow);
  drive(dt * slow);
  if (driving) shake *= Math.exp(-11 * dt); else update(dt * slow);
  if (fly.on) flight(dt); const eye = fly.on ? fly.at : hero.position;
  rideButton.classList.toggle('show', canRide()); updateUse();
  if (dummy.mode === 'fight' || punch.active) people.scare(hero.position.x, hero.position.z, punch.active && dummy.mode !== 'fight' ? 3 : 7); // от драки расходятся
  people.update(dt * slow, camera, eye, dummy.root.position, car);
  animals.update(dt * slow, camera, eye, dummy.root.position, car);
  holes.update(dt, car, driving, (p) => { shake = Math.max(shake, 0.6 + p); sound.play('hit', 0.3 + p * 0.4, 0.55); });
  grandmas.update(dt, driving ? car.position : hero.position, driving ? Math.abs(car.speed) > 6 : speed > 3, gameEl.classList.contains('menu-open'));
  drawFoeBar();
  if (pick) pickCamera(); else if (!driving) footsteps();
  if (showing) showing.forEach((g, i) => {
    const s = taxi.show(i); g ??= showing[i] = car.parked(i, true); if (!g) return;
    g.position.x = s.spot[0]; g.position.z = s.spot[1]; g.rotation.y = s.heading;
    g.visible = !taxi.on && (car.level !== i || Math.hypot(car.position.x - s.spot[0], car.position.z - s.spot[1]) > 3);
    if (g.visible && !driving && Math.hypot(hero.position.x - s.spot[0], hero.position.z - s.spot[1]) < 3.2) { car.taxi(i); car.restore(...s.spot, s.heading); g.visible = false; }
  });
  swapExit();
  salon.update(eye, camera.position);
  tuning.update(eye, driving, !taxi.on && !school.on);
  shop.button.hidden = driving || Math.hypot(hero.position.x - SALON[0], hero.position.z - SALON[1] - 1.5) > 1.8;
  parked.update(eye, hero.position, !driving, !taxi.on && !school.on);
  fence.visible = !school.on;
  school.update(Boolean(pick) || gameEl.classList.contains('menu-open'));
  taxi.update(dt, Boolean(pick) || gameEl.classList.contains('menu-open'));
  snow.update(dt, driving || courier.riding || Boolean(pick) || heroDown.active);
  courier.update(dt, Boolean(pick) || gameEl.classList.contains('menu-open'), driving || taxi.on || school.on || heroDown.active);
  gas.update(Boolean(pick) || school.on);
  quests.look(camera);
  quests.update(dt, driving || Boolean(pick), driving || Boolean(pick) || zoom === 0); daylight(dt); fx?.(dt, driving); xmas.update(dt, eye.x, eye.z, canvas.height);
  { const far = scene.fog.far + 20; if (camera.far !== far) { camera.far = far; camera.updateProjectionMatrix(); } } // всё, что дальше тумана, не рисуется
  for (const t of plaza.towns) t.m.visible = Math.hypot(camera.position.x - t.x, camera.position.z - t.z) < t.r + (fly.on ? 310 : t.near ?? 125); // далёкие куски районов не рисуются, украшения дворов пропадают раньше
  plaza.trees(camera, eye.x, eye.z);
  if (cityMap.open) return; // под картой город не рисуется
  tuning.view(camera);
  renderer.render(scene, camera);
  drawMap();
});
