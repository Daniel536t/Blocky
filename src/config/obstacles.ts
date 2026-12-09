/**
 * Obstacle types that are not the crusher: swinging hammers and collapsing
 * floor tiles. All maths here is pure, so the runner can be tested without a
 * renderer or a physics world.
 */
import { PLAYER } from './player';

export type HammerKind = 'pendulum' | 'rotator';

export interface HammerSpec {
  id: string;
  kind: HammerKind;
  /** Short HUD label. */
  label: string;
  /** Fixed Z of the hammer. */
  z: number;
  /** Pivot X (pendulum) or post X (rotator). */
  x: number;
  /** Seconds for one full swing / turn. */
  periodSeconds: number;
  /** 0..1 offset inside the period. */
  phase: number;
  /** Pendulum swing amplitude in radians. */
  amplitude: number;
  /** Pendulum arm length in world units. */
  armLength: number;
  /** Radius of the hammer head. */
  headRadius: number;
  /** Height of the pendulum pivot. */
  pivotY: number;
  /** Rotator: half length of the sweeping bar. */
  beamLength: number;
  /** Rotator: bar height above the floor. */
  beamHeight: number;
  /** Rotator: bar thickness. */
  beamThickness: number;
  /** Seconds of slow movement before full speed (fair warning). */
  warmupSeconds: number;
  /** Horizontal knockback speed applied to a hit player. */
  hitStrength: number;
  /** Seconds the player cannot control after a hit. */
  stunSeconds: number;
  accent: string;
}

export const HAMMER_DEFAULTS = {
  kind: 'pendulum' as HammerKind,
  phase: 0,
  amplitude: 0.9,
  armLength: 6.2,
  headRadius: 1.25,
  pivotY: 8,
  beamLength: 14,
  beamHeight: 0.55,
  beamThickness: 0.55,
  periodSeconds: 3.4,
  warmupSeconds: 1.8,
  hitStrength: 13,
  stunSeconds: 0.75,
  accent: '#ffb24a',
} as const;

/** 0..1 ramp that reaches 1 after `warmupSeconds` of activation. */
export function warmupScale(time: number, warmupSeconds: number) {
  if (warmupSeconds <= 0) return 1;
  const t = Math.max(0, Math.min(1, time / warmupSeconds));
  // Smooth start, then full speed. Never zero, or the head would snap.
  return 0.12 + 0.88 * (t * t * (3 - 2 * t));
}

/** Swing angle in radians for a pendulum (0 = straight down). */
export function hammerAngle(spec: HammerSpec, time: number) {
  const scale = warmupScale(time, spec.warmupSeconds);
  const turn = (time / Math.max(0.4, spec.periodSeconds) + spec.phase) * Math.PI * 2;
  return Math.sin(turn) * spec.amplitude * scale;
}

/** World position of a pendulum head. */
export function hammerHeadPosition(spec: HammerSpec, time: number) {
  const angle = hammerAngle(spec, time);
  return {
    x: spec.x + Math.sin(angle) * spec.armLength,
    y: spec.pivotY - Math.cos(angle) * spec.armLength,
    z: spec.z,
    angle,
  };
}

/** Rotation (radians around Y) of a rotator bar. */
export function rotatorAngle(spec: HammerSpec, time: number) {
  const scale = warmupScale(time, spec.warmupSeconds);
  const direction = 1;
  const turn = (time / Math.max(0.4, spec.periodSeconds)) * Math.PI * 2 * scale;
  return spec.phase * Math.PI * 2 + turn * direction;
}

/** Horizontal direction a rotator bar pushes a player at a given angle. */
export function rotatorPush(angle: number) {
  return { x: -Math.sin(angle), z: -Math.cos(angle) };
}

/** Lowest point of a pendulum head: must be low enough to be a real threat. */
export function pendulumLowestY(spec: HammerSpec) {
  return spec.pivotY - spec.armLength;
}

/**
 * Fairness checks for one hammer. An empty list means the hammer is fair:
 * it always leaves a safe lane and its head is a real, readable height.
 */
export function validateHammer(spec: HammerSpec, platformWidth: number): string[] {
  const errors: string[] = [];
  const prefix = `[hammer:${spec.id}]`;
  if (spec.periodSeconds < 1.6) errors.push(`${prefix} period is too fast to read`);
  if (spec.warmupSeconds < 0.8) errors.push(`${prefix} needs a longer warm-up`);

  if (spec.kind === 'pendulum') {
    const sweep = Math.sin(Math.min(spec.amplitude, Math.PI / 2)) * spec.armLength + spec.headRadius;
    const safeLane = platformWidth / 2 - (Math.abs(spec.x) + sweep);
    if (safeLane < 1.2) errors.push(`${prefix} leaves no safe lane at the edge`);
    if (spec.amplitude <= 0.2 || spec.amplitude > 1.25) {
      errors.push(`${prefix} amplitude out of range`);
    }
    const lowest = pendulumLowestY(spec);
    if (lowest - spec.headRadius > 2.5) errors.push(`${prefix} hangs too high to threaten`);
    if (lowest - spec.headRadius < 0.3) errors.push(`${prefix} head scrapes the floor`);
  } else {
    if (spec.beamLength < 4) errors.push(`${prefix} sweeper bar is too short`);
    if (spec.beamLength + 1.5 > platformWidth / 2) {
      errors.push(`${prefix} sweeper bar blocks the whole platform`);
    }
    if (spec.beamHeight + spec.beamThickness / 2 > 1.4) {
      errors.push(`${prefix} sweeper bar is too high to jump`);
    }
  }
  return errors;
}

/** One collapsing floor zone. */
export interface FloorZoneSpec {
  id: string;
  /** Section number (1-based). */
  section: number;
  /** Near edge (higher Z) where the player enters. */
  startZ: number;
  /** Far edge (lower Z) where the player leaves. */
  endZ: number;
  rows: number;
  cols: number;
  /** Columns that drop for each row. Authored, never random. */
  collapseColumns: number[][];
  periodSeconds: number;
  warningSeconds: number;
  fallSeconds: number;
  goneSeconds: number;
  riseSeconds: number;
  /** Delay between rows, so the collapse travels like a wave. */
  rowOffsetSeconds: number;
  /** The player must be deeper than this Z for the zone to wake. */
  triggerZ: number;
  accent: string;
}

export type FloorTilePhase = 'solid' | 'warning' | 'falling' | 'gone' | 'rising';

export interface FloorTileState {
  phase: FloorTilePhase;
  /** 0..1 progress inside the current phase. */
  progress: number;
  /** True while the tile has no collision. */
  open: boolean;
}

/** Local cycle time for a row, wrapped into [0, period). */
export function floorRowTime(zone: FloorZoneSpec, row: number, time: number) {
  const period = Math.max(1, zone.periodSeconds);
  const local = time - row * zone.rowOffsetSeconds;
  return ((local % period) + period) % period;
}

/** Full phase state for one tile. */
export function floorTileState(zone: FloorZoneSpec, row: number, time: number): FloorTileState {
  const period = Math.max(1, zone.periodSeconds);
  const u = floorRowTime(zone, row, time);
  const warning = zone.warningSeconds;
  const fall = zone.fallSeconds;
  const gone = zone.goneSeconds;
  const rise = zone.riseSeconds;
  const rest = Math.max(0.1, period - (warning + fall + gone + rise));

  if (u < warning) {
    return { phase: 'warning', progress: warning > 0 ? u / warning : 1, open: false };
  }
  if (u < warning + fall) {
    return { phase: 'falling', progress: (u - warning) / fall, open: true };
  }
  if (u < warning + fall + gone) {
    return { phase: 'gone', progress: (u - warning - fall) / gone, open: true };
  }
  if (u < warning + fall + gone + rise) {
    return { phase: 'rising', progress: (u - warning - fall - gone) / rise, open: true };
  }
  return { phase: 'solid', progress: (u - warning - fall - gone - rise) / rest, open: false };
}

/** How far the tile has dropped, in world units (for the visual). */
export function floorTileDrop(state: FloorTileState) {
  if (state.phase === 'falling') return 7 * state.progress * state.progress;
  if (state.phase === 'gone') return 7;
  if (state.phase === 'rising') return 7 * (1 - state.progress);
  return 0;
}

/**
 * A collapse layout is fair when every row keeps at least two safe columns and
 * two neighbouring rows always share a safe column (so a player can stop and
 * wait at the boundary).
 */
export function validateFloorZone(zone: FloorZoneSpec, platformWidth: number): string[] {
  const errors: string[] = [];
  const prefix = `[floor:${zone.id}]`;
  if (zone.rows < 1) errors.push(`${prefix} has no rows`);
  if (zone.cols < 4) errors.push(`${prefix} needs at least 4 columns`);
  if (zone.collapseColumns.length !== zone.rows) {
    errors.push(`${prefix} needs one collapse set per row`);
  }
  if (zone.startZ <= zone.endZ) errors.push(`${prefix} runs the wrong way`);
  if (zone.warningSeconds < 0.6) errors.push(`${prefix} warning is too short`);

  const tileWidth = platformWidth / zone.cols;
  if (tileWidth < PLAYER.capsuleRadius * 2 + 1.2) {
    errors.push(`${prefix} tiles are too narrow`);
  }

  zone.collapseColumns.forEach((columns, row) => {
    if (new Set(columns).size !== columns.length) {
      errors.push(`${prefix} row ${row} repeats a column`);
    }
    columns.forEach((col) => {
      if (col < 0 || col >= zone.cols) errors.push(`${prefix} row ${row} column ${col} is outside`);
    });
    if (columns.length > zone.cols - 2) {
      errors.push(`${prefix} row ${row} leaves fewer than two safe columns`);
    }
  });

  for (let row = 0; row < zone.collapseColumns.length - 1; row += 1) {
    const a = safeColumns(zone, row);
    const b = safeColumns(zone, row + 1);
    const shared = a.filter((col) => b.includes(col));
    if (shared.length === 0) {
      errors.push(`${prefix} rows ${row} and ${row + 1} share no safe column`);
    }
  }
  return errors;
}

export function safeColumns(zone: FloorZoneSpec, row: number) {
  const collapsed = zone.collapseColumns[row] ?? [];
  return Array.from({ length: zone.cols }, (_, col) => col).filter((col) => !collapsed.includes(col));
}

/** Tile geometry in world space. */
export function floorTile(zone: FloorZoneSpec, row: number, col: number, platformWidth: number) {
  const depth = (zone.startZ - zone.endZ) / zone.rows;
  const tileWidth = platformWidth / zone.cols;
  return {
    x: -platformWidth / 2 + tileWidth * (col + 0.5),
    z: zone.startZ - depth * (row + 0.5),
    width: tileWidth,
    depth,
  };
}
