import { Euler, Quaternion, Vector3 } from 'three';

// Rig.apply composes model-space deltas from the pelvis outward. Work on the final
// blended arm pose so gestures and card throws share the same shoulder mechanics.
export function shoulderRig(rig) {
  const e = new Euler();
  const axis = new Vector3();
  const inverse = new Quaternion();
  const limbs = [];
  for (const [suffix, sign] of [
    ['l', 1],
    ['r', -1],
  ]) {
    const upper = 'upperarm_' + suffix;
    const clavicle = 'clavicle_' + suffix;
    if (!rig.bones[clavicle] || rig.bones[upper]?.parent !== rig.bones[clavicle]) continue;
    const helper = 'deltoid_' + suffix;
    const lower = 'lowerarm_' + suffix;
    const wrist = 'hand_' + suffix;
    const twists = ['lowerarm_twist_02_' + suffix, 'lowerarm_twist_01_' + suffix];
    const roll = twists.every((name) => rig.bones[name]?.parent === rig.bones[lower]);
    limbs.push({ sign, upper, clavicle, lower, helper, wrist, twists, roll });
  }
  return function articulate(pose, breath, balance, reach, swing = 0) {
    for (const { sign, upper, clavicle, helper, wrist, lower, twists, roll } of limbs) {
      const arm = pose.get(upper);
      if (!arm) continue;
      // The shoulder blade glides forward as the arm reaches, rising further on overhead gestures.
      axis.set(sign, 0, 0).applyQuaternion(arm);
      const forward = 0.105 * axis.z + (sign < 0 ? 0.17 * reach : -0.04 * reach) + 0.055 * sign * swing;
      const lift =
        0.056 * breath +
        sign * 0.043 * balance +
        0.19 * Math.max(0, axis.y + 0.23) +
        (sign < 0 ? 0.07 * reach : 0);
      if (!pose.has(clavicle)) pose.set(clavicle, new Quaternion());
      const collar = pose.get(clavicle).setFromEuler(e.set(0, -sign * forward, sign * lift));
      // Cancel inherited rotation at the elbow chain without cancelling the shoulder's displacement.
      arm.multiply(inverse.copy(collar).invert());
      if (rig.bones[helper]) {
        if (!pose.has(helper)) pose.set(helper, new Quaternion());
        pose.get(helper).identity().slerp(arm, 0.53);
      }
      const hand = pose.get(wrist);
      if (!roll || !hand || !pose.has(lower)) continue;
      // Extract pronation around the forearm, leaving the bend at the wrist.
      axis.set(sign, 0, 0);
      for (const name of ['spine_01', 'spine_03', 'spine_05', clavicle, upper, lower]) {
        const q = pose.get(name);
        if (q) axis.applyQuaternion(q);
      }
      const rotation = 2 * Math.atan2(hand.x * axis.x + hand.y * axis.y + hand.z * axis.z, hand.w);
      for (let i = 0; i < twists.length; i++) {
        const name = twists[i];
        if (!pose.has(name)) pose.set(name, new Quaternion());
        pose.get(name).setFromAxisAngle(axis, rotation * (i ? 0.75 : 0.36));
      }
    }
  };
}
