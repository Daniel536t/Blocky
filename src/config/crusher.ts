/**
 * Crusher wall config. The wall is a voxel brick grid with rectangular holes
 * cut out of it. Every brick is a solid Rapier collider; the holes are genuine
 * gaps, so a player inside a hole passes through the wall untouched.
 */

export interface CrusherOpening {
  /** Left-most brick column of the hole. */
  col: number;
  /** Width of the hole in bricks. */
  width: number;
  /** Bottom brick row of the hole. */
  row: number;
  /** Height of the hole in bricks. */
  height: number;
}

/**
 * One attack of the crusher. Patterns are authored by hand and validated
 * before the game uses them, so a run can never be impossible.
 */
export interface CrusherPattern {
  id: string;
  /** Short label for the HUD, e.g. "Three gates". */
  label: string;
  openings: CrusherOpening[];
  /** Movement speed in units per second. */
  speed: number;
  /** Seconds of red warning lights before the countdown. */
  warningSeconds: number;
  /** Seconds of 3-2-1 countdown before the wall starts to move. */
  countdownSeconds: number;
  /** Seconds between the wall leaving and the next attack. */
  recoverySeconds: number;
  /**
   * Optional stop mid-sweep. The wall holds position, then continues. This is
   * the "unpredictable" beat: still authored, still readable, never random.
   */
  midPause?: { at: number; seconds: number };
}

export interface CrusherConfig {
  id: string;
  brickSize: number;
  cols: number;
  rows: number;
  /** Wall thickness in world units. */
  depth: number;
  /** Wall starts here (further from the player) and moves towards +Z. */
  startZ: number;
  endZ: number;
  /** Seconds the wall stays at endZ after a sweep. */
  completeSeconds: number;
  /** Authored attack sequence. Played in order, then looped. */
  patterns: CrusherPattern[];
  colors: string[];
}

export function crusherWidth(config: CrusherConfig) {
  return config.cols * config.brickSize;
}

export function crusherHeight(config: CrusherConfig) {
  return config.rows * config.brickSize;
}

/** Travel time in seconds for one sweep. */
export function crusherTravelTime(config: CrusherConfig, pattern: CrusherPattern) {
  return Math.abs(config.endZ - config.startZ) / Math.max(0.1, pattern.speed);
}

/** Centre X of an opening in world units (wall is centred on x = 0). */
export function openingCenterX(config: CrusherConfig, opening: CrusherOpening) {
  return (opening.col + opening.width / 2) * config.brickSize - crusherWidth(config) / 2;
}
