import * as THREE from 'three';

// A procedural animation rig. All pose rotations are expressed in the character's
// model space (+Y up, +Z forward, +X = character's left), independent of the
// bone's own local axes. Each rotation is applied on top of whatever the parent
// chain already did, so "rotate thigh about X" always swings the leg forward/back.

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _q2 = new THREE.Quaternion();

export class Rig {
  constructor(sceneRoot) {
    this.root = sceneRoot;
    sceneRoot.updateMatrixWorld(true);
    const rootInv = sceneRoot.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.bones = {};
    this.list = [];
    sceneRoot.traverse((o) => {
      if (o.isBone) {
        this.bones[o.name] = o;
        this.list.push(o);
      }
    });
    this.restLocal = new Map();
    this.staticParent = new Map();
    this.world = new Map();
    for (const b of this.list) {
      this.restLocal.set(b, b.quaternion.clone());
      if (!b.parent || !b.parent.isBone) {
        const pq = b.parent ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
        this.staticParent.set(b, rootInv.clone().multiply(pq));
      }
      this.world.set(b, new THREE.Quaternion());
    }
    // rest world (model space) quats
    this.restWorld = new Map();
    for (const b of this.list) {
      const pw = b.parent && b.parent.isBone ? this.restWorld.get(b.parent) : this.staticParent.get(b);
      this.restWorld.set(b, pw.clone().multiply(b.quaternion));
    }
    this.restPos = new Map();
    for (const b of this.list) this.restPos.set(b, b.position.clone());
    // Which side is the character's left in model space
    const hl = this.bones.hand_l, hr = this.bones.hand_r;
    const pl = new THREE.Vector3(), pr = new THREE.Vector3();
    const inv = new THREE.Matrix4().copy(sceneRoot.matrixWorld).invert();
    if (hl && hr) {
      hl.getWorldPosition(pl).applyMatrix4(inv);
      hr.getWorldPosition(pr).applyMatrix4(inv);
      this.leftSign = Math.sign(pl.x - pr.x) || 1;
    } else this.leftSign = 1;
  }

  // pose: Map<boneName, Quaternion>
  apply(pose) {
    const inv = new THREE.Quaternion();
    for (const b of this.list) {
      const parentW = b.parent && b.parent.isBone ? this.world.get(b.parent) : this.staticParent.get(b);
      const w = this.world.get(b).copy(parentW).multiply(this.restLocal.get(b));
      const R = pose.get(b.name);
      const RL = pose.local ? pose.local.get(b.name) : null;
      if (RL) {
        // rotation expressed in the rest-pose frame, carried along by the parent chain
        const prw = b.parent && b.parent.isBone ? this.restWorld.get(b.parent) : this.staticParent.get(b);
        inv.copy(prw).invert();
        const local = _q2.copy(inv).multiply(RL).multiply(prw).multiply(this.restLocal.get(b));
        w.copy(parentW).multiply(local);
        if (R) w.premultiply(R);
        inv.copy(parentW).invert();
        b.quaternion.copy(inv).multiply(w);
      } else if (R) {
        w.premultiply(R);
        inv.copy(parentW).invert();
        b.quaternion.copy(inv).multiply(w);
      } else {
        b.quaternion.copy(this.restLocal.get(b));
      }
    }
  }
}

// A Pose is a Map of bone -> model-space delta rotation.
export class Pose {
  constructor() { this.m = new Map(); }
  clear() { for (const q of this.m.values()) q.identity(); if (this.local) for (const q of this.local.values()) q.identity(); return this; }
  rotAxis(name, axis, angle) {
    let q = this.m.get(name);
    if (!q) { q = new THREE.Quaternion(); this.m.set(name, q); }
    _q.setFromAxisAngle(axis, angle);
    q.premultiply(_q);
    return this;
  }
  get(n) { return this.m.get(n); }
  // Apply rotation (euler radians, order YXZ by default) after existing rotation
  rot(name, x = 0, y = 0, z = 0, order = 'YXZ') {
    let q = this.m.get(name);
    if (!q) { q = new THREE.Quaternion(); this.m.set(name, q); }
    _e.set(x, y, z, order);
    _q.setFromEuler(_e);
    q.premultiply(_q);
    return this;
  }
  // Rotation in rest (T-pose) model frame, carried with the parent chain (good for fingers/hands)
  rotLocal(name, x = 0, y = 0, z = 0, order = 'YXZ') {
    if (!this.local) this.local = new Map();
    let q = this.local.get(name);
    if (!q) { q = new THREE.Quaternion(); this.local.set(name, q); }
    _e.set(x, y, z, order);
    _q.setFromEuler(_e);
    q.premultiply(_q);
    return this;
  }
  copy(other) {
    for (const [k, q] of other.m) {
      let t = this.m.get(k);
      if (!t) { t = new THREE.Quaternion(); this.m.set(k, t); }
      t.copy(q);
    }
    for (const [k, q] of this.m) if (!other.m.has(k)) q.identity();
    return this;
  }
  // Blend this toward other by weight (for bones listed in mask, or all)
  blend(other, w, mask) {
    if (w <= 0) return this;
    for (const [k, q] of other.m) {
      if (mask && !mask.has(k)) continue;
      let t = this.m.get(k);
      if (!t) { t = new THREE.Quaternion(); this.m.set(k, t); }
      t.slerp(q, Math.min(1, w));
    }
    if (mask) {
      for (const k of mask) if (!other.m.has(k) && this.m.has(k)) this.m.get(k).slerp(IDENT, Math.min(1, w));
    }
    return this;
  }
}
const IDENT = new THREE.Quaternion();

export const UPPER = new Set([
  'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01', 'neck_02', 'head',
  'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r',
]);
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
export const FINGER_BONES = { l: [], r: [] };
for (const s of ['l', 'r']) for (const f of FINGERS) for (const i of ['01', '02', '03']) FINGER_BONES[s].push(`${f}_${i}_${s}`);
for (const s of ['l', 'r']) for (const n of FINGER_BONES[s]) UPPER.add(n);
