import * as THREE from 'three';
import { Pose, UPPER, FINGER_BONES } from './rig.js';

// Procedural animation controller for the ape rig.
// Everything is authored in model space: +Z forward, +Y up, and `L` tells us
// which X sign is the character's left.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
// piecewise smooth key interpolation: keys = [[u, v], ...]
export function K(u, keys) {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [u1, v1] = keys[i];
    if (u <= u1) {
      const [u0, v0] = keys[i - 1];
      const t = (u - u0) / (u1 - u0 || 1);
      // short segments are strikes/snaps: ease-out so they whip instead of drifting in; long ones stay smooth
      return lerp(v0, v1, u1 - u0 < 0.18 ? 1 - (1 - t) * (1 - t) * (1 - t) : smooth(t));
    }
  }
  return keys[keys.length - 1][1];
}
const _axis = new THREE.Vector3();
const LOWER = new Set(['pelvis', 'spine_01', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']);

// The same curve drives the hand and the string. The oscillation begins at
// the existing projectile release event, including on low frame rates.
export function bowDraw(u, release = .62) {
  if (u < release) return smooth(Math.min(1, u / (release * .84)));
  const t = u - release;
  return Math.max(0, 1 - t * 22) - .12 * Math.sin(52 * t) * Math.exp(-12 * t);
}

export class AnimController {
  constructor(rig, opts = {}) {
    this.rig = rig;
    this.L = rig.leftSign;
    this.weaponStyle = opts.style || 'mage'; // mage | warrior | ranger
    this.pose = new Pose();
    this.loco = new Pose();
    this.act = new Pose();
    this.time = 0;
    this.phase = 0;
    this.speed = 0; // smoothed m/s
    this.moveLocal = new THREE.Vector2(0, 1); // x = strafe (left +), y = forward
    this.action = null; // {name, t, dur, mask}
    this.actionWeight = 0;
    this.combat = 0; // 0..1 combat stance
    this.hit = 0;
    this.gesture = null;
    this.dead = 0;
    this.deadT = 0;
    this.channel = 0; // sustained spell glow pose
    this.bodyOffset = new THREE.Vector3(); // vertical bob / dodge offsets, applied by owner
    this.bodyRot = new THREE.Euler(); // extra whole-body rotation (rolls, death fall)
    this.events = [];
    this.lean = 0;
    this.turnLean = 0;
    this.emote = null;
    // idle life: slow weight shifts between legs and occasional glances
    this.wShift = 0.6; this.wTarget = 0.6; this.wTimer = 4;
    this.look = 0; this.lookTarget = 0; this.lookTimer = 2.5;
    // fidgets: every few seconds of standing still, one small habit plays out (scratch, stretch, glance...)
    this.fidget = null; this.fidgetTimer = 4 + Math.random() * 3; this.lastFidget = '';
  }

  side(s) { return s === 'l' ? this.L : -this.L; }
  armDown(p, s, a = 1.32) { p.rot(`upperarm_${s}`, 0, 0, -this.side(s) * a); }
  // swing arm forward (+a) / back (-a) about the lateral axis
  armFwd(p, s, a) { p.rot(`upperarm_${s}`, -a, 0, 0); }
  armYaw(p, s, a) { p.rot(`upperarm_${s}`, 0, (s === 'r' ? this.L : -this.L) * a, 0); }
  // raise arm sideways (abduct): + lifts arm out to the side
  armOut(p, s, a) { p.rot(`upperarm_${s}`, 0, 0, this.side(s) * a); }
  elbow(p, s, a) { p.rot(`lowerarm_${s}`, -a, 0, 0); }
  elbowIn(p, s, a) { p.rot(`lowerarm_${s}`, 0, (s === 'r' ? this.L : -this.L) * a, 0); }
  grip(p, s, a) {
    // curl fingers in the rest (T-pose) frame where fingers point along +-X
    const z = -this.side(s) * a;
    for (const n of FINGER_BONES[s]) {
      if (n.startsWith('thumb')) p.rotLocal(n, 0, this.side(s) * a * 0.35, z * 0.3);
      else p.rotLocal(n, 0, 0, z * (n.includes('_01_') ? 0.9 : 0.75));
    }
  }

  // Brief additive gestures never occupy the attack channel or delay input.
  react(kind) {
    this.gesture = {kind, t:0, duration:kind==='ascend' ? .94 : .52};
  }

  play(name, dur, opts = {}) {
    this.action = { name, t: 0, dur, mask: opts.full ? null : UPPER, full: !!opts.full, fired: false, fireAt: opts.fireAt ?? 0.5, onFire: opts.onFire, variant: opts.variant || 0 };
    this.combat = 1;
  }
  get busy() { return !!this.action && this.action.t < this.action.dur * 0.85; }

  update(dt, speed, moveLocal, opts = {}) {
    this.time += dt;
    const t = this.time;
    this.speed = lerp(this.speed, speed, 1 - Math.exp(-dt * 10));
    if (moveLocal && moveLocal.lengthSq() > 0.001) this.moveLocal.lerp(moveLocal, 1 - Math.exp(-dt * 10)).normalize();
    const sp = this.speed;
    const strideLen = sp > 4.5 ? 2.3 : 1.6;
    this.phase += (sp / strideLen) * Math.PI * dt * 1.0;
    this.combat = Math.max(0, this.combat - dt * 0.6);
    this.hit = Math.max(0, this.hit - dt * 4);
    this.turnLean = lerp(this.turnLean, opts.turnRate || 0, 1 - Math.exp(-dt * 6));

    const L = this.L;
    const p = this.loco.clear();
    const walkW = clamp(sp / 3.0, 0, 1);
    const runW = clamp((sp - 3.5) / 3.5, 0, 1);
    const ph = this.phase;
    const s1 = Math.sin(ph), c1 = Math.cos(ph);
    const breathe = Math.sin(t * 1.7);

    // ---------- legs ----------
    const mx = this.moveLocal.x, mz = this.moveLocal.y;
    _axis.set(mz, 0, -mx).normalize();
    const back = mz < -0.3;
    const swing = lerp(0.42, 0.68, runW) * walkW;
    const legL = s1, legR = -s1;
    p.rotAxis('thigh_l', _axis, -legL * swing - runW * 0.15 * walkW);
    p.rotAxis('thigh_r', _axis, -legR * swing - runW * 0.15 * walkW);
    // knee bends while leg passes under / recovers
    const kneeAmt = lerp(0.55, 1.25, runW) * walkW;
    const kL = Math.max(0, Math.sin(ph + (back ? -1.4 : 1.4))) * kneeAmt + 0.06 + 0.04 * walkW;
    const kR = Math.max(0, Math.sin(ph + Math.PI + (back ? -1.4 : 1.4))) * kneeAmt + 0.06 + 0.04 * walkW;
    // idle stance: slight knee bend, feet a touch apart
    const idleW = 1 - walkW;
    p.rot('thigh_l', -0.05 * idleW, 0, -L * 0.03 * idleW);
    p.rot('thigh_r', -0.05 * idleW, 0, L * 0.03 * idleW);
    p.rot('calf_l', kL + 0.08 * idleW, 0, 0);
    p.rot('calf_r', kR + 0.08 * idleW, 0, 0);
    p.rot('foot_l', -kL * 0.45 + legL * swing * 0.3 - 0.03 * idleW, 0, 0);
    p.rot('foot_r', -kR * 0.45 + legR * swing * 0.3 - 0.03 * idleW, 0, 0);

    // ---------- pelvis & spine ----------
    const bob = Math.abs(Math.cos(ph)) * lerp(0.035, 0.08, runW) * walkW;
    this.bodyOffset.x = 0;
    this.bodyOffset.y = -bob + 0.0 - (0.012 * idleW) * (1 + breathe * 0.4);
    p.rot('pelvis', 0, s1 * 0.12 * walkW, -c1 * 0.04 * walkW);
    const lean = (runW * 0.22 + walkW * 0.05) * (back ? -0.4 : 1) + this.lean;
    p.rot('spine_01', lean * 0.4, -s1 * 0.1 * walkW, 0);
    p.rot('spine_03', lean * 0.4 + breathe * 0.012, -s1 * 0.08 * walkW, this.turnLean * 0.08);
    p.rot('spine_05', breathe * 0.015, 0, 0);
    p.rot('neck_01', -lean * 0.5 + 0.04, s1 * 0.05 * walkW, 0);
    p.rot('head', Math.sin(t * 0.7) * 0.02 * idleW, Math.sin(t * 0.43) * 0.08 * idleW, 0);

    // ---------- arms ----------
    for (const s of ['l', 'r']) {
      const sg = s === 'l' ? 1 : -1;
      this.armDown(p, s, 1.32 - 0.03 * breathe * idleW);
      const armSwing = (s === 'l' ? -legL : -legR) * lerp(0.35, 0.75, runW) * walkW;
      let held = this.heldArm(s);
      this.armFwd(p, s, (held ? armSwing * 0.25 + 0.18 : armSwing) + 0.05);
      this.elbow(p, s, (held ? 0.75 : 0.25 + runW * 0.9 + Math.max(0, armSwing) * 0.4) + breathe * 0.02 * idleW);
      this.grip(p, s, held ? 1.0 : 0.35);
      if (held) this.armOut(p, s, 0.12);
    }
    // ---------- relaxed idle stance (contrapposto) ----------
    if (idleW > 0.001) this.idleStance(p, idleW * (1 - this.dead), dt, breathe);
    if (this.weaponStyle === 'warrior') {
      // shield arm guards
      this.armYaw(p, 'l', 0.25 * (1 - runW));
    }

    // ---------- combat stance blend ----------
    if (this.combat > 0) {
      const w = smooth(clamp(this.combat * 2, 0, 1)) * (1 - runW * 0.5);
      const c = this.act.clear();
      this.stance(c);
      p.blend(c, w, UPPER);
    }

    // ---------- actions ----------
    let actionFull = false;
    if (this.action) {
      const a = this.action;
      a.t += dt;
      const u = clamp(a.t / a.dur, 0, 1);
      if (!a.fired && u >= a.fireAt) { a.fired = true; a.onFire && a.onFire(); }
      const c = this.act.clear();
      this.actionPose(c, a.name, u, a);
      const fadeIn = clamp(a.t / 0.08, 0, 1);
      const fadeOut = clamp((1 - u) / 0.22, 0, 1);
      this.actionWeight = smooth(Math.min(fadeIn, fadeOut));
      p.blend(c, this.actionWeight, a.full ? null : UPPER);
      actionFull = a.full;
      if (a.t >= a.dur) { this.action = null; this.actionWeight = 0; this.combat = 1; }
    }
    if (!this.action || !actionFull) { this.bodyRot.x = lerp(this.bodyRot.x, 0, 1 - Math.exp(-dt * 12)); this.bodyRot.z = lerp(this.bodyRot.z, 0, 1 - Math.exp(-dt * 12)); }

    if (this.gesture) {
      const g = this.gesture;
      g.t += dt;
      const u = g.t / g.duration;
      if (u >= 1 || this.dead || this.action || this.hit > 0) this.gesture = null;
      else {
        const lift = K(u, [[0,0],[.36,1],[.57,.93],[1,0]]);
        if (g.kind === 'ascend') {
          p.rot('spine_03', -.13*lift, 0, 0);
          p.rot('neck_01', -.2*lift, 0, 0);
          for (const side of ['l','r']) {
            this.armOut(p, side, .46*lift);
            this.elbow(p, side, .16*lift);
          }
        } else {
          const call = g.kind === 'summon';
          this.armFwd(p, 'l', (call ? 1.12 : .66)*lift);
          this.armOut(p, 'l', (call ? .53 : .15)*lift);
          this.grip(p, 'l', -.34*lift);
          p.rot('spine_03', (call ? -.08 : .19)*lift, -.15*lift*L, 0);
        }
      }
    }

    // ---------- hit flinch ----------
    if (this.hit > 0) {
      const h = Math.sin(this.hit * Math.PI) * 0.3;
      p.rot('spine_03', -h * 0.6, 0, h * 0.3);
      p.rot('head', -h * 0.8, 0, 0);
    }

    // ---------- death ----------
    if (this.dead > 0) {
      this.deadT += dt;
      const u = clamp(this.deadT / 1.1, 0, 1);
      const d = this.act.clear();
      this.deathPose(d, u);
      p.blend(d, smooth(clamp(this.deadT / 0.25, 0, 1)), null);
      const fall = easeIn(clamp((this.deadT - 0.25) / 0.7, 0, 1));
      this.bodyRot.x = -fall * 1.45;
      this.bodyOffset.y = -fall * 0.35 + Math.sin(fall * Math.PI) * 0.12 - K(u, [[0, 0], [0.25, 0.35], [1, 0]]) * 0.2;
    }

    this.rig.apply(p);
  }

  idleStance(p, w, dt, breathe) {
    const L = this.L, t = this.time;
    this.wTimer -= dt;
    if (this.wTimer <= 0) { this.wTarget = -Math.sign(this.wTarget || 1) * (0.55 + Math.random() * 0.45); this.wTimer = 5 + Math.random() * 5; }
    this.wShift = lerp(this.wShift, this.wTarget, 1 - Math.exp(-dt * 1.6));
    this.lookTimer -= dt;
    if (this.lookTimer <= 0) { this.lookTarget = Math.random() < 0.4 ? 0 : (Math.random() - 0.5) * 0.9; this.lookTimer = 2 + Math.random() * 4; }
    this.look = lerp(this.look, this.lookTarget, 1 - Math.exp(-dt * 3));
    const ws = this.wShift; // + = weight on left leg
    const wl = Math.max(0, ws), wr = Math.max(0, -ws);
    const sd = (s) => this.side(s);
    // legs: stance a little wider, toes turned out, free leg relaxed with a bent knee
    for (const s of ['l', 'r']) {
      const free = s === 'l' ? wr : wl, load = s === 'l' ? wl : wr;
      p.rot(`thigh_${s}`, (-0.1 * free + 0.02 * load) * w, sd(s) * 0.1 * w, sd(s) * (0.075 + 0.04 * free - 0.035 * load) * w);
      p.rot(`calf_${s}`, (0.07 + 0.2 * free) * w, 0, 0);
      p.rot(`foot_${s}`, (-0.05 - 0.1 * free) * w, 0, -sd(s) * (0.04 + 0.03 * free) * w);
    }
    // hips drop toward the free leg, chest counters so shoulders tilt the other way
    p.rot('pelvis', 0, L * ws * 0.05 * w, -L * ws * 0.05 * w);
    p.rot('spine_01', 0.03 * w, 0, L * ws * 0.03 * w);
    p.rot('spine_03', (0.07 + breathe * 0.015) * w, -L * ws * 0.03 * w, L * ws * 0.04 * w);
    p.rot('spine_05', (0.06 - breathe * 0.02) * w, 0, 0);
    p.rot('neck_01', -0.06 * w, this.look * 0.35 * w, -L * ws * 0.02 * w);
    p.rot('head', -0.05 * w, this.look * 0.5 * w, L * this.look * 0.08 * w);
    this.bodyOffset.x = -L * ws * 0.022 * w;
    this.bodyOffset.y -= 0.018 * w;
    // never perfectly still: layered slow sways through hips, chest and head
    const sw1 = Math.sin(t * 0.37) + Math.sin(t * 0.61 + 1.3) * 0.5, sw2 = Math.sin(t * 0.29 + 2.1) + Math.sin(t * 0.83) * 0.35;
    p.rot('pelvis', 0, sw1 * 0.025 * w, sw2 * 0.012 * w);
    p.rot('spine_03', sw2 * 0.02 * w, sw1 * 0.035 * w, -sw2 * 0.02 * w);
    p.rot('head', Math.sin(t * 1.13) * 0.025 * w, Math.sin(t * 0.71 + 0.5) * 0.04 * w, Math.sin(t * 0.53) * 0.02 * w);
    this.bodyOffset.x += sw2 * 0.006 * w;
    this.updateFidget(p, w, dt);
    // shoulders drop and roll forward a touch; breathing lifts them
    for (const s of ['l', 'r']) {
      p.rot(`clavicle_${s}`, 0, (s === 'r' ? L : -L) * 0.12 * w, -sd(s) * (0.07 - breathe * 0.02) * w);
      if (this.heldArm(s)) {
        // weapon arm: bring the grip in closer to the body
        if (this.weaponStyle === 'mage') { this.armFwd(p, s, -0.14 * w); this.armOut(p, s, 0.04 * w); this.elbow(p, s, 0.12 * w); }
        if (this.weaponStyle === 'warrior' && s === 'r') { this.armFwd(p, s, -0.1 * w); this.elbow(p, s, -0.25 * w); p.rot('hand_r', 1.0 * w, 0, -0.5 * L * w); }
        continue;
      }
      // free arm hangs close to the body, elbow soft, palm turned toward the thigh
      this.armOut(p, s, -0.19 * w);
      this.armFwd(p, s, -0.07 * w);
      this.elbow(p, s, 0.2 * w);
      p.rot(`lowerarm_${s}`, 0, (s === 'r' ? L : -L) * 0.45 * w, 0);
      this.grip(p, s, 0.15 * w);
    }
  }

  updateFidget(p, w, dt) {
    const L = this.L, sd = (s) => this.side(s);
    const calm = w > 0.95 && !this.action && this.combat < 0.05 && !this.dead;
    if (!this.fidget) {
      this.fidgetTimer -= calm ? dt : dt * 0.2;
      if (this.fidgetTimer <= 0 && calm) {
        const free = ['l', 'r'].find((x) => !this.heldArm(x));
        const kinds = ['neck', 'shoulders', 'look', 'bounce'].concat(free ? ['scratch', 'shades', 'stretch'] : []).filter((k) => k !== this.lastFidget);
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        this.fidget = { kind, t: 0, dur: { neck: 2.4, shoulders: 1.8, look: 3.2, bounce: 1.6, scratch: 2.2, shades: 1.6, stretch: 2.6 }[kind], s: free || 'r' };
        this.lastFidget = kind;
      }
      return;
    }
    const F = this.fidget; F.t += dt;
    const u = Math.min(1, F.t / F.dur);
    // ease in and out, cancelled instantly if the player moves or attacks
    const e = calm ? Math.sin(u * Math.PI) ** 0.8 * w : 0;
    const s = F.s;
    if (F.kind === 'neck') { const a = u * Math.PI * 2.2; p.rot('neck_01', Math.sin(a) * 0.22 * e, 0, Math.cos(a) * 0.2 * e); p.rot('head', Math.sin(a) * 0.12 * e, 0, Math.cos(a) * 0.1 * e); }
    else if (F.kind === 'shoulders') { const r = Math.sin(u * Math.PI * 2); for (const x of ['l', 'r']) p.rot(`clavicle_${x}`, -0.1 * r * e, 0, sd(x) * 0.16 * Math.max(0, Math.sin(u * Math.PI)) * e); p.rot('spine_05', -0.08 * e, 0, 0); }
    else if (F.kind === 'look') { const side = u < 0.5 ? 1 : -1, k = Math.sin((u < 0.5 ? u * 2 : (u - 0.5) * 2) * Math.PI); p.rot('head', 0, side * L * 0.7 * k * w, 0); p.rot('neck_01', 0, side * L * 0.3 * k * w, 0); p.rot('spine_03', 0, side * L * 0.12 * k * w, 0); }
    else if (F.kind === 'bounce') { const b = Math.abs(Math.sin(u * Math.PI * 4)); this.bodyOffset.y += b * 0.03 * e; for (const x of ['l', 'r']) p.rot(`foot_${x}`, -0.12 * b * e, 0, 0); p.rot('head', -0.04 * b * e, 0, 0); }
    else if (F.kind === 'scratch') { // scratch the back of the head, head tilts into the hand
      this.armFwd(p, s, 1.2 * e); this.armOut(p, s, 1.1 * e); this.elbow(p, s, 2.1 * e + Math.sin(F.t * 22) * 0.12 * e);
      p.rot('head', 0.08 * e, 0, sd(s) * 0.14 * e); this.grip(p, s, 0.5 * e); }
    else if (F.kind === 'shades') { // push the shades up the nose
      this.armFwd(p, s, 1.75 * e); this.armYaw(p, s, -0.5 * e); this.elbow(p, s, 2.45 * e); p.rot('head', -0.12 * e, 0, 0); this.grip(p, s, 0.6 * e); }
    else if (F.kind === 'stretch') { // free arm reaches up and back, chest opens, a little yawn of the head
      this.armFwd(p, s, 2.7 * e); this.armOut(p, s, 0.35 * e); this.elbow(p, s, 0.35 * e); p.rot('spine_05', -0.12 * e, 0, 0); p.rot('head', -0.18 * e, 0, 0); }
    if (u >= 1 || (!calm && F.t > 0.05)) { this.fidget = null; this.fidgetTimer = 5 + Math.random() * 6; }
  }

  heldArm(s) {
    if (this.weaponStyle === 'mage') return s === 'l';
    if (this.weaponStyle === 'warrior') return true;
    if (this.weaponStyle === 'ranger') return s === 'l';
    return false;
  }

  stance(c) {
    // ready-to-fight upper body
    const L = this.L;
    for (const s of ["l", "r"]) this.armDown(c, s, 1.3);
    if (this.weaponStyle === 'mage') {
      // casting hand ready near the hip, staff forward
      this.armFwd(c, 'r', 0.55); this.armOut(c, 'r', 0.25); this.elbow(c, 'r', 0.9); this.grip(c, 'r', 0.15);
      this.armFwd(c, 'l', 0.45); this.armOut(c, 'l', 0.1); this.elbow(c, 'l', 0.8); this.grip(c, 'l', 1);
      c.rot('spine_03', 0.08, 0, 0);
    } else if (this.weaponStyle === 'warrior') {
      this.armFwd(c, 'r', 0.5); this.armOut(c, 'r', 0.2); this.elbow(c, 'r', 1.1); this.grip(c, 'r', 1);
      this.armFwd(c, 'l', 0.9); this.armYaw(c, 'l', 0.4); this.elbow(c, 'l', 1.3); this.grip(c, 'l', 1);
      c.rot('spine_03', 0.12, 0, 0);
    } else {
      this.armFwd(c, 'l', 0.6); this.elbow(c, 'l', 0.5); this.grip(c, 'l', 1);
      this.armFwd(c, 'r', 0.4); this.elbow(c, 'r', 0.9); this.grip(c, 'r', 0.6);
      c.rot('spine_03', 0.1, 0, 0);
    }
  }

  actionPose(c, name, u, a) {
    const L = this.L;
    for (const s of ["l", "r"]) this.armDown(c, s, 1.3);
    switch (name) {
      // ================= MAGE =================
      case 'lance':
      case 'fracture':
      case 'vortex': {
        // Drive both hands through the recast release. Fire lunges, ice
        // spreads the arms outwards and storm draws them in to a point.
        const wind = K(u, [[0,0],[.25,1],[a.fireAt,0],[1,0]]);
        const thrust = K(u, [[0,0],[.22,0],[a.fireAt,1],[.55,1],[1,.1]]);
        const twist = name === 'lance' ? .48 : name === 'vortex' ? -.24 : 0;
        for (const s of ['l','r']) {
          const reach = name === 'lance' && s === 'l' ? .68 : 1.53;
          this.armFwd(c,s,.46 + .24*wind + (reach-.46)*thrust);
          this.armOut(c,s,name === 'fracture' ? 1.18*thrust : .62*wind);
          this.armYaw(c,s,name === 'vortex' ? .52*thrust : .18*wind);
          this.elbow(c,s,.32 + 1.15*wind - .22*thrust);
          this.grip(c,s,.36*wind - .3*thrust);
        }
        c.rot('spine_03', -.16*wind + .22*thrust, L*twist*(wind-thrust),0);
        c.rot('neck_01', -.1*thrust,-L*twist*(wind-thrust)*.48,0);
        break;
      }
      case 'bolt': {
        // quick right-hand thrust
        const thrust = K(u, [[0, .22], [.16, -.38], [a.fireAt, 1], [.55, .94], [.7, .45], [1, .2]]);
        c.rot('hand_r', -.32 * thrust, 0, .12 * L * thrust);
        const raise = K(u, [[0, .55], [.16, .42], [a.fireAt, 1.54], [.64, 1.29], [1, .65]]);
        this.armFwd(c, 'r', raise);
        this.armYaw(c, 'r', 0.35 * thrust);
        this.elbow(c, 'r', K(u, [[0, 1.4], [0.28, 0.1], [0.7, 0.15], [1, 0.8]]));
        this.grip(c, 'r', K(u, [[0, 0.8], [0.28, -0.2], [1, 0.3]]));
        c.rot('spine_03', 0.05, -L * 0.25 * thrust, 0);
        c.rot('spine_05', 0, -L * 0.12 * thrust, 0);
        this.armFwd(c, 'l', 0.4); this.elbow(c, 'l', 0.8); this.grip(c, 'l', 1);
        break;
      }
      case 'fireball': {
        // wind-up hand at shoulder, hurl forward
        const wind = K(u, [[0, 0], [0.35, 1], [0.45, 0], [1, 0]]);
        const thr = K(u, [[0, 0], [.33, 0], [a.fireAt, 1], [.6, 1.08], [.78, .76], [1, .4]]);
        c.rot('hand_r', .38 * wind - .28 * thr, 0, L * .15 * thr);
        c.rot('neck_01', .1 * wind, L * (.2 * thr - .28 * wind), 0);
        this.armFwd(c, 'r', 0.6 * wind + 1.5 * thr - 0.3 * wind);
        this.armOut(c, 'r', 0.9 * wind);
        this.elbow(c, 'r', 2.0 * wind + 0.15 * thr);
        this.armYaw(c, 'r', 0.4 * thr);
        this.grip(c, 'r', -0.3 * thr + 0.6 * wind);
        c.rot('spine_03', -0.15 * wind + 0.2 * thr, L * (0.5 * wind - 0.45 * thr), 0);
        c.rot('spine_05', 0, L * (0.25 * wind - 0.2 * thr), 0);
        c.rot('pelvis', 0, L * (0.25 * wind - 0.2 * thr), 0);
        this.armFwd(c, 'l', 0.5 + 0.3 * wind); this.elbow(c, 'l', 0.9); this.grip(c, 'l', 1);
        if (u > 0.3) this.lean = 0;
        break;
      }
      case 'nova': {
        // gather both hands up, then slam down and out with a crouch (full body)
        const up = K(u, [[0, 0], [0.35, 1], [0.45, 0], [1, 0]]);
        const sl = K(u, [[0, 0], [0.35, 0], [0.48, 1], [0.8, 1], [1, 0]]);
        for (const s of ['l', 'r']) {
          this.armOut(c, s, 1.0 * up + 0.8 * sl);
          this.armFwd(c, s, 0.9 * up - 0.2 * sl);
          this.elbow(c, s, 1.2 * up + 0.1 * sl);
          this.grip(c, s, s === 'l' ? 1 : -0.2 * sl);
        }
        c.rot('spine_03', -0.25 * up + 0.35 * sl, 0, 0);
        c.rot('neck_01', 0.2 * up - 0.15 * sl, 0, 0);
        const crouch = sl;
        c.rot('thigh_l', -0.7 * crouch, 0, -L * 0.15 * crouch);
        c.rot('thigh_r', -0.7 * crouch, 0, L * 0.15 * crouch);
        c.rot('calf_l', 1.3 * crouch, 0, 0); c.rot('calf_r', 1.3 * crouch, 0, 0);
        c.rot('foot_l', -0.6 * crouch, 0, 0); c.rot('foot_r', -0.6 * crouch, 0, 0);
        this.bodyOffset.y = -0.32 * crouch + 0.06 * up;
        break;
      }
      case 'chain': {
        const p = K(u, [[0, 0], [0.25, 1], [0.8, 1], [1, 0.3]]);
        const jitter = Math.sin(u * 70) * 0.05 * p;
        for (const s of ['l', 'r']) {
          this.armFwd(c, s, 1.35 * p + jitter);
          this.armYaw(c, s, 0.3 * p);
          this.elbow(c, s, 0.2 + jitter);
          this.grip(c, s, s === 'l' ? 1 : -0.35 * p);
        }
        c.rot('spine_03', 0.12 * p, 0, 0);
        c.rot('head', -0.05 * p, 0, 0);
        break;
      }
      case 'meteor': {
        // both arms to the sky, hold, bring down
        const up = K(u, [[0, 0], [0.3, 1], [0.65, 1], [0.78, 0.2], [1, 0]]);
        const dn = K(u, [[0, 0], [0.65, 0], [0.78, 1], [1, 0.4]]);
        for (const s of ['l', 'r']) {
          this.armFwd(c, s, 2.7 * up + 1.2 * dn);
          this.armOut(c, s, 0.3 * up);
          this.elbow(c, s, 0.3 * up + 0.2 * dn);
          this.grip(c, s, s === 'l' ? 1 : -0.3);
        }
        c.rot('spine_03', -0.3 * up + 0.35 * dn, 0, 0);
        c.rot('neck_01', -0.35 * up, 0, 0);
        c.rot('head', -0.2 * up, 0, 0);
        c.rot('thigh_l', -0.25 * dn, 0, 0); c.rot('thigh_r', -0.25 * dn, 0, 0);
        c.rot('calf_l', 0.5 * dn, 0, 0); c.rot('calf_r', 0.5 * dn, 0, 0);
        this.bodyOffset.y = -0.1 * dn;
        break;
      }
      case 'blink': {
        const k = K(u, [[0, 0], [0.4, 1], [1, 0]]);
        for (const s of ['l', 'r']) { this.armOut(c, s, 0.4 * k); this.armFwd(c, s, -0.4 * k); this.elbow(c, s, 0.3); }
        c.rot('spine_03', 0.4 * k, 0, 0);
        c.rot('thigh_l', -0.4 * k, 0, 0); c.rot('thigh_r', -0.4 * k, 0, 0);
        c.rot('calf_l', 0.8 * k, 0, 0); c.rot('calf_r', 0.8 * k, 0, 0);
        this.bodyOffset.y = -0.15 * k;
        break;
      }
      case 'drink': {
        const k = K(u, [[0, 0], [0.3, 1], [0.75, 1], [1, 0]]);
        this.armFwd(c, 'r', 1.3 * k); this.armYaw(c, 'r', 0.6 * k); this.elbow(c, 'r', 2.0 * k); this.grip(c, 'r', 0.7);
        c.rot('neck_01', -0.3 * K(u, [[0, 0], [0.4, 1], [0.7, 1], [1, 0]]), 0, 0);
        this.armFwd(c, 'l', 0.3); this.elbow(c, 'l', 0.8); this.grip(c, 'l', 1);
        break;
      }
      // ================= WARRIOR =================
      case 'slash': {
        const v = a.variant % 3;
        const wind = K(u, [[0, 0], [0.3, 1], [0.42, 0], [1, 0]]);
        const sw = K(u, [[0, 0], [.28, 0], [a.fireAt, .88], [.61, 1.1], [.8, .64], [1, .3]]);
        const snap = K(u, [[0, 0], [.29, -.26], [a.fireAt, .18], [.59, .35], [.87, 0], [1, 0]]);
        const dir = v === 1 ? -1 : 1;
        if (v < 2) {
          // Let the blade lead through contact while the head tracks the foe.
          c.rot('hand_r', 0, dir * L * snap, -.1 * sw);
          c.rot('neck_01', 0, dir * L * (.32 * sw - .22 * wind), 0);
          this.armOut(c, 'r', 1.1 * wind + 0.9 * sw);
          this.armFwd(c, 'r', 0.3 * wind + 1.0 * sw);
          this.armYaw(c, 'r', dir * (-1.0 * wind + 1.4 * sw));
          this.elbow(c, 'r', 1.4 * wind + 0.2 * sw);
          c.rot('spine_03', 0.1, L * dir * (0.6 * wind - 0.7 * sw), 0);
          c.rot('pelvis', 0, L * dir * (0.25 * wind - 0.3 * sw), 0);
        } else {
          // overhead chop
          c.rot('hand_r', snap, 0, 0);
          this.armFwd(c, 'r', 2.8 * wind + 1.1 * sw);
          this.elbow(c, 'r', 1.3 * wind + 0.1 * sw);
          c.rot('spine_03', -0.25 * wind + 0.45 * sw, 0, 0);
          c.rot('thigh_l', -0.3 * sw, 0, 0); c.rot('calf_l', 0.5 * sw, 0, 0);
        }
        this.grip(c, 'r', 1);
        this.armFwd(c, 'l', 0.8); this.armYaw(c, 'l', 0.4); this.elbow(c, 'l', 1.3); this.grip(c, 'l', 1);
        break;
      }
      case 'whirl': {
        for (const s of ['l', 'r']) { this.armOut(c, s, 1.25); this.armFwd(c, s, 0.3); this.elbow(c, s, 0.3); this.grip(c, s, 1); }
        c.rot('spine_03', 0.25, 0, 0);
        c.rot('thigh_l', -0.4, 0, -L * 0.2); c.rot('thigh_r', -0.4, 0, L * 0.2);
        c.rot('calf_l', 0.8, 0, 0); c.rot('calf_r', 0.8, 0, 0);
        this.bodyOffset.y = -0.15;
        break;
      }
      case 'bash': {
        const k = K(u, [[0, 0], [0.25, -0.4], [0.45, 1], [0.8, 1], [1, 0]]);
        this.armFwd(c, 'l', 1.2 + 0.4 * k); this.armYaw(c, 'l', 0.5); this.elbow(c, 'l', 1.2 - 0.9 * Math.max(0, k)); this.grip(c, 'l', 1);
        this.armFwd(c, 'r', 0.3); this.elbow(c, 'r', 1.0); this.grip(c, 'r', 1);
        c.rot('spine_03', 0.25 * k, -L * 0.3 * k, 0);
        break;
      }
      case 'warcry': {
        const k = K(u, [[0, 0], [0.3, 1], [0.8, 1], [1, 0]]);
        for (const s of ['l', 'r']) { this.armOut(c, s, 0.9 * k); this.armFwd(c, s, 0.6 * k); this.elbow(c, s, 1.6 * k); this.grip(c, s, 1); }
        c.rot('spine_03', -0.3 * k, 0, 0);
        c.rot('neck_01', -0.35 * k, 0, 0);
        c.rot('thigh_l', -0.2 * k, 0, -L * 0.25 * k); c.rot('thigh_r', -0.2 * k, 0, L * 0.25 * k);
        c.rot('calf_l', 0.4 * k, 0, 0); c.rot('calf_r', 0.4 * k, 0, 0);
        this.bodyOffset.y = -0.08 * k;
        break;
      }
      case 'leap': {
        const up = K(u, [[0, 0], [0.4, 1], [0.6, 1], [0.7, 0], [1, 0]]);
        const sl = K(u, [[0, 0], [0.6, 0], [0.72, 1], [0.9, 1], [1, 0]]);
        this.armFwd(c, 'r', 2.8 * up + 0.9 * sl); this.elbow(c, 'r', 1.0 * up); this.grip(c, 'r', 1);
        this.armFwd(c, 'l', 1.2 * up + 0.8 * sl); this.armOut(c, 'l', 0.6 * up); this.elbow(c, 'l', 1.0); this.grip(c, 'l', 1);
        c.rot('spine_03', -0.3 * up + 0.5 * sl, 0, 0);
        c.rot('thigh_l', -0.9 * up - 0.7 * sl, 0, 0); c.rot('thigh_r', -0.3 * up - 0.7 * sl, 0, 0);
        c.rot('calf_l', 1.4 * up + 1.2 * sl, 0, 0); c.rot('calf_r', 0.9 * up + 1.2 * sl, 0, 0);
        c.rot('foot_l', -0.5 * sl, 0, 0); c.rot('foot_r', -0.5 * sl, 0, 0);
        this.bodyOffset.y = -0.3 * sl;
        break;
      }
      // ================= RANGER =================
      case 'shoot': {
        const draw = bowDraw(u, a.fireAt);
        const aim = K(u, [[0, 0.3], [0.25, 1], [0.85, 1], [1, 0.4]]);
        this.armFwd(c, 'l', 1.55 * aim); this.armYaw(c, 'l', -0.15 * aim); this.elbow(c, 'l', 0.05); this.grip(c, 'l', 1);
        const recoil = K(u, [[0, 0], [a.fireAt, 0], [.71, 1], [.96, 0], [1, 0]]);
        c.rot('hand_r', -.22 * recoil, 0, .24 * L * recoil);
        this.armFwd(c, 'r', 1.45 * aim - .36 * recoil); this.armYaw(c, 'r', 0.5 * aim); this.armOut(c, 'r', 0.35 * draw);
        this.elbow(c, 'r', 0.6 + 1.8 * draw);
        this.grip(c, 'r', 0.5 - 0.6 * (1 - draw) * (u > 0.62 ? 1 : 0));
        c.rot('spine_03', 0, L * 0.5 * aim, 0);
        c.rot('spine_05', 0, L * 0.25 * aim, 0);
        c.rot('neck_01', 0, -L * 0.55 * aim, 0);
        c.rot('head', 0, -L * 0.2 * aim, 0);
        break;
      }
      case 'skyshot': {
        const draw = bowDraw(u, a.fireAt);
        this.armFwd(c, 'l', 2.4); this.elbow(c, 'l', 0.05); this.grip(c, 'l', 1);
        this.armFwd(c, 'r', 2.2); this.armYaw(c, 'r', 0.4); this.elbow(c, 'r', 0.6 + 1.6 * draw); this.grip(c, 'r', 0.5);
        c.rot('spine_03', -0.35, L * 0.4, 0);
        c.rot('neck_01', -0.3, -L * 0.3, 0);
        break;
      }
      case 'roll': {
        // tuck and roll forward (full body, bodyRot handled here)
        const tuck = K(u, [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]);
        for (const s of ['l', 'r']) { this.armFwd(c, s, 1.2 * tuck); this.elbow(c, s, 1.8 * tuck); this.grip(c, s, 1); }
        c.rot('spine_03', 0.6 * tuck, 0, 0);
        c.rot('neck_01', 0.5 * tuck, 0, 0);
        c.rot('thigh_l', -1.8 * tuck, 0, 0); c.rot('thigh_r', -1.8 * tuck, 0, 0);
        c.rot('calf_l', 2.2 * tuck, 0, 0); c.rot('calf_r', 2.2 * tuck, 0, 0);
        this.bodyRot.x = K(u, [[0, 0], [0.15, 0], [0.85, Math.PI * 2], [1, Math.PI * 2]]);
        if (u >= 1) this.bodyRot.x = 0;
        this.bodyOffset.y = -0.65 * tuck + 0.0;
        break;
      }
      case 'hit': {
        const k = K(u, [[0, 0], [0.2, 1], [1, 0]]);
        c.rot('spine_03', -0.3 * k, 0, 0);
        break;
      }
      case 'emote_flex': {
        const k = K(u, [[0, 0], [0.2, 1], [0.85, 1], [1, 0]]);
        for (const s of ['l', 'r']) { this.armOut(c, s, 1.2 * k); this.elbow(c, s, 2.0 * k); this.armFwd(c, s, 0.2 * k); this.grip(c, s, 1); }
        c.rot('spine_03', -0.12 * k, 0, 0);
        c.rot('head', -0.15 * k, Math.sin(u * 12) * 0.1 * k, 0);
        break;
      }
      default: break;
    }
  }

  deathPose(c, u) {
    const L = this.L;
    const k = smooth(u);
    for (const s of ['l', 'r']) { this.armDown(c, s, 1.2); this.armOut(c, s, 0.9 * k); this.armFwd(c, s, 0.6 * k); this.elbow(c, s, 0.4); }
    c.rot('spine_03', -0.35 * k, 0, 0);
    c.rot('neck_01', -0.5 * k, 0, 0);
    c.rot('head', -0.3 * k, L * 0.4 * k, 0);
    c.rot('thigh_l', -0.5 * k, 0, -L * 0.1); c.rot('thigh_r', -0.2 * k, 0, L * 0.12);
    c.rot('calf_l', 0.7 * k, 0, 0); c.rot('calf_r', 0.2 * k, 0, 0);
  }
}
