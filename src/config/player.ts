/** Player movement tuning. Units per second. */
export const PLAYER = {
  spawn: { x: -4, y: 1.1, z: 20 },
  /** Capsule: half height of the cylinder part and radius. */
  capsuleHalfHeight: 0.55,
  capsuleRadius: 0.35,
  /** Centre of the capsule above the feet. */
  centerOffset: 0.9,
  /** Visual scale of the block character (collider stays the same). */
  modelScale: 1.18,
  moveSpeed: 9,
  jumpSpeed: 8.8,
  /** How quickly the player reaches full speed / stops. */
  acceleration: 26,
  deceleration: 34,
  /** Horizontal control while airborne (0..1). */
  airControl: 0.72,
  /** Extra downward force when the jump key is released early. */
  fallMultiplier: 1.9,
  /** Grace period after leaving a ledge where a jump still works. */
  coyoteTime: 0.12,
  /** Press jump slightly before landing and it still fires. */
  jumpBufferTime: 0.16,
  turnSpeed: 16,
  /** Ground ray length from the capsule centre. */
  groundRayLength: 1.08,
  colors: {
    skin: '#f6c9a0',
    torso: '#2f7ef7',
    sleeves: '#2f7ef7',
    trim: '#ffd24a',
    legs: '#22304a',
    shoes: '#f4f6fb',
    hair: '#25304f',
  },
} as const;

export const CAMERA = {
  offset: { x: 0, y: 6.6, z: 11.8 },
  lookAtHeight: 1.45,
  /** Higher = tighter follow. */
  followSharpness: 7,
  lookSharpness: 11,
  /** Vertical follow is a little softer than the horizontal follow. */
  verticalSharpness: 4.5,
  /** Gap kept between the camera and a blocking collider. */
  collisionPadding: 0.45,
  spectator: {
    radius: 17,
    height: 10,
    orbitSpeed: 0.16,
    lookHeight: 1.4,
    blendSharpness: 3,
  },
} as const;
