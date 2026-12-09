import type { HammerSpec } from '../../config/obstacles';
import { hammerAngle, hammerHeadPosition, rotatorAngle } from '../../config/obstacles';

export { hammerAngle, hammerHeadPosition, rotatorAngle };

/**
 * One clock per hammer. It sleeps until the player gets near, then runs a
 * short warm-up and a steady authored swing. Deterministic: same player path,
 * same swing.
 */
export class HammerClock {
  time = 0;
  active = false;

  update(dt: number, playerZ: number, triggerZ: number) {
    if (!this.active && playerZ <= triggerZ) this.active = true;
    if (this.active) this.time += dt;
    return this.active;
  }

  reset() {
    this.time = 0;
    this.active = false;
  }
}

/** Dev/test registry: lets the browser probe inspect and park a hammer. */
export const hammerRegistry = new Map<string, { spec: HammerSpec; clock: HammerClock }>();

export function hammerState(spec: HammerSpec, time: number) {
  if (spec.kind === 'rotator') {
    return { kind: 'rotator' as const, angle: rotatorAngle(spec, time) };
  }
  const head = hammerHeadPosition(spec, time);
  return { kind: 'pendulum' as const, angle: hammerAngle(spec, time), head };
}

/** Horizontal head speed, used for the knockback direction. */
export function hammerHeadDirection(spec: HammerSpec, time: number) {
  const before = hammerHeadPosition(spec, time - 0.04);
  const after = hammerHeadPosition(spec, time + 0.04);
  const dx = after.x - before.x;
  const length = Math.abs(dx) < 0.0001 ? 1 : Math.sign(dx);
  return { x: length, z: 0 };
}
