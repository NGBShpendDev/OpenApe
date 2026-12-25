// People: BAYC #1407 and every trainer, all moved by the rig and procedural animation
// from Bored of the Deep (rig.js, anim.js). Trainer models use other bone names, so they are renamed here.
import * as THREE from 'three';
import { Rig } from './rig.js';
import { AnimController, K } from './anim.js';

const BONES = { Hips: 'pelvis', Spine02: 'spine_01', Spine01: 'spine_03', Spine: 'spine_05', neck: 'neck_01', Head: 'head',
  LeftShoulder: 'clavicle_l', LeftArm: 'upperarm_l', LeftForeArm: 'lowerarm_l', LeftHand: 'hand_l', RightShoulder: 'clavicle_r', RightArm: 'upperarm_r', RightForeArm: 'lowerarm_r', RightHand: 'hand_r',
  LeftUpLeg: 'thigh_l', LeftLeg: 'calf_l', LeftFoot: 'foot_l', LeftToeBase: 'ball_l', RightUpLeg: 'thigh_r', RightLeg: 'calf_r', RightFoot: 'foot_r', RightToeBase: 'ball_r' };

class PersonAnim extends AnimController {
  droop = 0; // how far the model's arms already hang below a T-pose
  armDown(p, s, a = 1.32) { super.armDown(p, s, a - this.droop); }
  stance() {}
  actionPose(c, name, u) {
    if (name === 'throw') {
      const w = K(u, [[0, 0], [.42, 1], [.56, 0], [1, 0]]), f = K(u, [[0, 0], [.42, 0], [.56, 1], [.8, .8], [1, 0]]);
      this.armDown(c, 'l', 1.2); this.armFwd(c, 'l', .8 * w - .2 * f); this.elbow(c, 'l', .5);
      this.armDown(c, 'r', 1.25 - .5 * w); this.armFwd(c, 'r', -1.2 * w + 1.9 * f); this.elbow(c, 'r', 1.5 * w + .15); this.grip(c, 'r', 1 - f);
      c.rot('spine_03', -.14 * w + .22 * f, this.L * (-.45 * w + .4 * f), 0); c.rot('head', 0, this.L * .2 * w, 0);
    } else if (name === 'point') {
      const k = K(u, [[0, 0], [.2, 1], [.75, 1], [1, 0]]);
      this.armDown(c, 'l', 1.3); this.armDown(c, 'r', 1.3 - .1 * k); this.armFwd(c, 'r', 1.45 * k); this.elbow(c, 'r', .1); this.grip(c, 'r', .8);
      c.rot('spine_03', .06 * k, this.L * .2 * k, 0);
    } else if (name === 'cheer') {
      const k = K(u, [[0, 0], [.15, 1], [.85, 1], [1, 0]]);
      for (const s of ['l', 'r']) { this.armDown(c, s, 1.3 - 2.3 * k); this.elbow(c, s, .5 * k); this.grip(c, s, 1); }
      c.rot('head', -.2 * k, Math.sin(u * 20) * .1 * k, 0); this.bodyOffset.y += Math.abs(Math.sin(u * 13)) * .14 * k;
    } else if (name === 'sulk') {
      const k = K(u, [[0, 0], [.2, 1], [.85, 1], [1, 0]]);
      for (const s of ['l', 'r']) this.armDown(c, s, 1.3); c.rot('spine_03', .35 * k, 0, 0); c.rot('head', .4 * k, Math.sin(u * 14) * .15 * k, 0);
    }
  }
}

// Pick low points across each sole once, while the mesh is in bind pose.
// Sampling just these vertices after posing avoids rescanning the whole mesh.
function soleSamples(root) {
  const v = new THREE.Vector3(), bins = new Map();
  root.traverse(mesh => {
    if (!mesh.isSkinnedMesh) return;
    for (let i=0; i<mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
      if (v.y > .065) continue;
      const key = Math.floor(v.x*10) + ',' + Math.floor(v.z*10);
      if (!bins.has(key) || bins.get(key).y > v.y) bins.set(key,{mesh,i,y:v.y});
    }
  });
  return [...bins.values()];
}

export class Person {
  constructor(model, height = 1.94) {
    const turned = new THREE.Group();
    this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.root.add(this.pivot);
    turned.add(model); this.pivot.add(turned); this.model = model;
    { model.traverse(o => { if (BONES[o.name]) o.name = BONES[o.name]; }); }
    turned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(turned, true), k = height / (box.max.y - box.min.y);
    // Normalize the bind pose once. The animation pivot only carries relative
    // motion, so it cannot add a second origin offset when the model is scaled.
    turned.position.y = -box.min.y;
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; const m = o.material; m.envMapIntensity = .6; m.metalness = Math.min(m.metalness, .1); m.roughness = Math.max(.6, m.roughness); if (/Fur|Head/.test(m.name)) m.roughness = 1; } });
    this.root.scale.setScalar(k); this.height = height;
    this.root.updateMatrixWorld(true);
    this.soles = soleSamples(this.root);
    this.probe = new THREE.Vector3();
    this.rig = new Rig(turned); this.anim = new PersonAnim(this.rig, { style: 'none' });
    const a = this.rig.bones.upperarm_l.getWorldPosition(new THREE.Vector3()), b = this.rig.bones.hand_l.getWorldPosition(new THREE.Vector3());
    this.anim.droop = Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z));
    this.anim.time = Math.random() * 20;
    this.speed = 0; this.fwd = new THREE.Vector2(0, 1);
  }
  play(name, dur = 1, at = .5) { return new Promise(r => this.anim.play(name, dur, { fireAt: at, onFire: r })); }
  hand(v = new THREE.Vector3()) { return (this.rig.bones.middle_01_r || this.rig.bones.hand_r).getWorldPosition(v); }
  update(dt, surface) {
    this.anim.combat = 0; this.anim.update(dt, this.speed, this.fwd);
    this.pivot.position.copy(this.anim.bodyOffset);
    // Keep a planted foot through idle weight shifts, turns and throws.
    // Leave the intentional lift during a cheer and the running stride intact.
    if (!surface || !this.soles.length || this.anim.action?.name === 'cheer') return;
    const weight = 1 - THREE.MathUtils.smoothstep(this.anim.speed, .1, 2);
    if (!weight) return;
    this.root.updateMatrixWorld(true);
    let lift = -Infinity;
    for (const {mesh,i} of this.soles) {
      const v = mesh.getVertexPosition(i,this.probe).applyMatrix4(mesh.matrixWorld);
      lift = Math.max(lift,surface.ground(v.x,v.z)-v.y);
    }
    this.pivot.position.y += weight * THREE.MathUtils.clamp(lift-.006,-.09,.09) / this.root.scale.y;
  }
  face(x, z, k = 1) { const r = this.root.rotation, w = Math.atan2(x - this.root.position.x, z - this.root.position.z); r.y += Math.atan2(Math.sin(w - r.y), Math.cos(w - r.y)) * k; }
}
