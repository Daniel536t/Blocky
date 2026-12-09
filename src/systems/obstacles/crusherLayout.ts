import {
  type CrusherConfig,
  type CrusherOpening,
  type CrusherPattern,
} from '../../config/crusher';
import { PLAYER } from '../../config/player';

export interface Brick {
  key: string;
  /** Local position inside the wall group. */
  position: [number, number, number];
  /** Full size of the brick collider. */
  size: [number, number, number];
  color: string;
}

function isInsideOpening(openings: CrusherOpening[], col: number, row: number) {
  return openings.some(
    (opening) =>
      col >= opening.col &&
      col < opening.col + opening.width &&
      row >= opening.row &&
      row < opening.row + opening.height,
  );
}

/**
 * Converts the brick grid into solid bricks, leaving out the holes.
 * Pure data: the renderer and the physics colliders both consume it.
 */
export function buildBricks(config: CrusherConfig, openings: CrusherOpening[]): Brick[] {
  const bricks: Brick[] = [];
  const size = config.brickSize;
  const offsetX = ((config.cols - 1) * size) / 2;
  const offsetY = size / 2;

  for (let row = 0; row < config.rows; row += 1) {
    for (let col = 0; col < config.cols; col += 1) {
      if (isInsideOpening(openings, col, row)) continue;
      const colorIndex = (row * config.cols + col) % config.colors.length;
      bricks.push({
        key: `${row}-${col}`,
        position: [col * size - offsetX, row * size + offsetY, 0],
        size: [size, size, config.depth],
        color: config.colors[colorIndex] ?? config.colors[0],
      });
    }
  }
  return bricks;
}

/**
 * Physical checks every opening must pass before a pattern can run.
 * Returns a list of problems; an empty list means the pattern is survivable.
 */
export function validatePattern(config: CrusherConfig, pattern: CrusherPattern): string[] {
  const errors: string[] = [];
  const prefix = `[crusher:${pattern.id}]`;
  /** The player capsule needs clearance plus a little margin on each side. */
  const minGap = PLAYER.capsuleRadius * 2 + 0.9;
  const minHeadroom = PLAYER.centerOffset + PLAYER.capsuleHalfHeight + PLAYER.capsuleRadius + 0.3;

  if (pattern.openings.length === 0) {
    errors.push(`${prefix} has no openings`);
  }
  if (pattern.openings.length > 5) {
    errors.push(`${prefix} has too many openings to read on screen`);
  }
  if (pattern.speed <= 0) errors.push(`${prefix} speed must be positive`);
  if (pattern.warningSeconds < 1) errors.push(`${prefix} warning is too short`);
  if (pattern.countdownSeconds < 2) errors.push(`${prefix} countdown is too short`);

  pattern.openings.forEach((opening, index) => {
    const id = `${prefix} opening ${index}`;
    if (opening.col < 0) errors.push(`${id} starts left of the wall`);
    if (opening.row < 0) errors.push(`${id} starts below the wall`);
    if (opening.width < 1) errors.push(`${id} has no width`);
    if (opening.height < 1) errors.push(`${id} has no height`);
    if (opening.col + opening.width > config.cols) {
      errors.push(`${id} runs past the right edge of the wall`);
    }
    if (opening.row + opening.height > config.rows) {
      errors.push(`${id} runs past the top of the wall`);
    }
    if (opening.width * config.brickSize < minGap) {
      errors.push(`${id} is too narrow for the player`);
    }
    if ((opening.row + opening.height) * config.brickSize < minHeadroom) {
      errors.push(`${id} has too little headroom`);
    }
  });

  for (let a = 0; a < pattern.openings.length; a += 1) {
    for (let b = a + 1; b < pattern.openings.length; b += 1) {
      const x = pattern.openings[a];
      const y = pattern.openings[b];
      const overlapX = x.col < y.col + y.width && y.col < x.col + x.width;
      const overlapY = x.row < y.row + y.height && y.row < x.row + x.height;
      if (overlapX && overlapY) {
        errors.push(`${prefix} openings ${a} and ${b} overlap`);
      }
    }
  }

  return errors;
}

/**
 * Drops patterns that fail validation. In development this fails loudly,
 * because a broken pattern is a content bug, not a runtime condition.
 */
export function sanitizePatterns(
  config: CrusherConfig,
  patterns: CrusherPattern[],
): CrusherPattern[] {
  const valid: CrusherPattern[] = [];
  patterns.forEach((pattern) => {
    const errors = validatePattern(config, pattern);
    if (errors.length === 0) {
      valid.push(pattern);
      return;
    }
    console.error('Invalid crusher pattern removed:', errors.join('; '));
    if (import.meta.env.DEV) throw new Error(errors.join('; '));
  });
  return valid.length > 0 ? valid : patterns.slice(0, 1);
}

export function patternOpeningsLabel(pattern: CrusherPattern) {
  return `${pattern.openings.length} ${pattern.openings.length === 1 ? 'gate' : 'gates'}`;
}
