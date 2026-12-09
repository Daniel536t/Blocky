/**
 * Knockback and stun for a hammer hit. The player keeps physics control of
 * gravity but loses steering for a moment, so a hit is funny and recoverable
 * instead of a hidden death.
 */
export const playerHit = {
  /** Seconds of lost control. */
  stun: 0,
  /** Seconds where another hit is ignored (no unfair chains). */
  invuln: 0,
  /** Pending impulse, applied by the player controller. */
  pending: false,
  vx: 0,
  vz: 0,
  /** Count of hits this round, used by the debug API. */
  count: 0,
};

export interface HitOptions {
  dirX: number;
  dirZ: number;
  strength: number;
  stun: number;
}

export function hitPlayer({ dirX, dirZ, strength, stun }: HitOptions): boolean {
  if (playerHit.invuln > 0) return false;
  const length = Math.hypot(dirX, dirZ) || 1;
  playerHit.pending = true;
  playerHit.vx = (dirX / length) * strength;
  playerHit.vz = (dirZ / length) * strength;
  playerHit.stun = stun;
  playerHit.invuln = Math.max(0.55, stun * 0.9);
  playerHit.count += 1;
  return true;
}

export function resetPlayerHit() {
  playerHit.stun = 0;
  playerHit.invuln = 0;
  playerHit.pending = false;
  playerHit.vx = 0;
  playerHit.vz = 0;
  playerHit.count = 0;
}
