import type { PlayerStatus } from '../types/game';

/**
 * Mutable, non-reactive channel between the physics player and the camera.
 * Written every physics frame; reading it does not trigger React renders.
 */
export const playerRuntime = {
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  speed: 0,
  verticalSpeed: 0,
  grounded: false,
  /** True while knocked back by a hammer. */
  stunned: false,
  status: 'alive' as PlayerStatus,
};
