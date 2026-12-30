// Посадка на скутере: поза за рулём из Driving_Loop (Quaternius Universal Animation Library, CC0),
// кисти и ступни закреплены на руле и площадке, чтобы не болтались при езде
import * as T from './lib/three.js';

export function makeRider(hero, bones) {
  const saved = [], keep = (o) => saved.push([o, o.quaternion.clone(), o.position.clone()]);
  const a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), pq = new T.Quaternion();
  const turn = (bone, from, to) => { q.setFromUnitVectors(from.normalize(), to.clone().normalize()); bone.parent.getWorldQuaternion(pq); bone.quaternion.premultiply(pq).premultiply(q).premultiply(pq.invert()); bone.updateMatrixWorld(true); };
  const aim = (bone, child, dir) => { keep(bone); bone.getWorldPosition(a); child.getWorldPosition(b); turn(bone, b.sub(a), dir); };
  function reach(top, mid, end, target, pole) { // две кости тянутся концом в точку, сустав уходит в сторону pole
    const s = top.getWorldPosition(new T.Vector3()), m = mid.getWorldPosition(new T.Vector3()), e = end.getWorldPosition(new T.Vector3()), l1 = s.distanceTo(m), l2 = m.distanceTo(e);
    const way = target.clone().sub(s), d = Math.min(l1 + l2 - 0.005, Math.max(Math.abs(l1 - l2) + 0.01, way.length())); way.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
    const joint = s.clone().addScaledVector(way, x).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
    aim(top, mid, joint.clone().sub(s)); aim(mid, end, s.addScaledVector(way, d).sub(joint));
  }
  function restore() { while (saved.length) { const [o, was, pos] = saved.pop(); o.quaternion.copy(was); o.position.copy(pos); } }
  function pose() {
    const need = ['Pelvis', 'Spine', 'Neck', ...['L', 'R'].flatMap((s) => ['Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm', 'Hand'].map((n) => s + '_' + n))];
    if (!need.every((n) => bones[n])) return;
    const body = hero.children.find((o) => o.getObjectByName(bones.Pelvis.name)); if (!body) return;
    hero.rotation.z = 0; // без пешеходного наклона на поворотах
    const dir = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(hero.quaternion), at = (x, y, z) => hero.localToWorld(new T.Vector3(x, y, z));
    hero.updateMatrixWorld(true);
    const flat = ['L', 'R'].map((s) => bones[s + '_Foot'].getWorldQuaternion(new T.Quaternion()));
    keep(body); hero.worldToLocal(bones.Pelvis.getWorldPosition(a));
    body.position.add(b.set(0, 0.9, -0.2).sub(a)); hero.updateMatrixWorld(true);
    const lean = 0.16;
    keep(bones.Spine); turn(bones.Spine, dir(0, 1, 0), dir(0, Math.cos(lean), Math.sin(lean)));
    keep(bones.Neck); turn(bones.Neck, dir(0, Math.cos(lean), Math.sin(lean)), dir(0, 1, 0));
    ['L', 'R'].forEach((s, i) => {
      const x = i ? -1 : 1;
      reach(bones[s + '_Thigh'], bones[s + '_Calf'], bones[s + '_Foot'], at(x * 0.13, 0.5, 0.17), dir(x * 0.2, 0.5, 1));
      const foot = bones[s + '_Foot']; keep(foot); foot.parent.getWorldQuaternion(pq); foot.quaternion.copy(pq.invert().multiply(flat[i])); foot.updateMatrixWorld(true);
      reach(bones[s + '_UpperArm'], bones[s + '_Forearm'], bones[s + '_Hand'], at(x * 0.29, 1.11, 0.24), dir(x * 0.45, -1, -0.15));
    });
  }
  return { pose, restore };
}
