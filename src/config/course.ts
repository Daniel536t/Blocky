/**
 * The Stage 1 course: five sections, one continuous run from the start block
 * to the finish gate. Player moves toward -Z, so every range is stored with a
 * HIGHER startZ and a LOWER endZ.
 *
 * All obstacle placement lives here. Components read it; the HUD reads the
 * section list. Nothing in this file touches React or the renderer.
 */
import { PLAYER } from './player';
import { crusherWidth, type CrusherConfig, type CrusherPattern } from './crusher';
import { DIFFICULTY_TUNING, type Difficulty, type DifficultyTuning } from './difficulty';
import {
  HAMMER_DEFAULTS,
  type FloorZoneSpec,
  type HammerSpec,
  validateFloorZone,
  validateHammer,
} from './obstacles';
import { sanitizePatterns } from '../systems/obstacles/crusherLayout';

export const COURSE_DIFFICULTY: Difficulty = 'normal';
const TUNING = DIFFICULTY_TUNING[COURSE_DIFFICULTY];

export interface CourseSection {
  /** 1-based section number. */
  section: number;
  id: string;
  title: string;
  /** One-line description for the HUD. */
  subtitle: string;
  hazard: string;
  /** Player enters at this Z. */
  startZ: number;
  /** Player leaves at this Z. */
  endZ: number;
  accent: string;
}

export const COURSE_SECTIONS: CourseSection[] = [
  {
    section: 1,
    id: 's1',
    title: 'Warm-Up Wall',
    subtitle: 'Learn the gates',
    hazard: 'Crusher',
    startZ: 96,
    endZ: 68,
    accent: '#6fd1ff',
  },
  {
    section: 2,
    id: 's2',
    title: 'Wild Wall',
    subtitle: 'Read the pattern',
    hazard: 'Crusher',
    startZ: 64,
    endZ: 28,
    accent: '#b98bff',
  },
  {
    section: 3,
    id: 's3',
    title: 'Hammer Alley',
    subtitle: 'Time the swings',
    hazard: 'Hammers',
    startZ: 28,
    endZ: 2,
    accent: '#ffb24a',
  },
  {
    section: 4,
    id: 's4',
    title: 'Floor Falls',
    subtitle: 'Keep moving',
    hazard: 'Collapsing floor',
    startZ: 2,
    endZ: -28,
    accent: '#4de0c0',
  },
  {
    section: 5,
    id: 's5',
    title: 'The Finale',
    subtitle: 'Everything at once',
    hazard: 'Crusher + hammers + floor',
    startZ: -28,
    endZ: -80,
    accent: '#ff5a5a',
  },
];

const PLATFORM = {
  width: 56,
  depth: 200,
  thickness: 2,
  centerZ: 4,
  startZ: 104,
  endZ: -96,
} as const;

export const COURSE = {
  platform: PLATFORM,
  spawn: { x: 0, y: 1.1, z: 96 },
  finishZ: -88,
  roundSeconds: 150,
  countdownSeconds: 3,
  waitingSeconds: 0.7,
  resolutionSeconds: 1.3,
  sections: COURSE_SECTIONS,
} as const;

/* ------------------------------------------------------------------ */
/* Crusher sites                                                       */
/* ------------------------------------------------------------------ */

const BRICK_COLORS = ['#d63031', '#c92a2a', '#e03131', '#c02626', '#d94343'];

function tunePattern(
  pattern: CrusherPattern,
  tuning: DifficultyTuning,
  cols: number,
): CrusherPattern {
  const widen = tuning.safeSpaceBonus;
  return {
    ...pattern,
    speed: Number((pattern.speed * tuning.crusherSpeed).toFixed(2)),
    warningSeconds: Number((pattern.warningSeconds * tuning.crusherWarning).toFixed(2)),
    recoverySeconds: Number((pattern.recoverySeconds * tuning.crusherRecovery).toFixed(2)),
    openings: pattern.openings.map((opening) => ({
      ...opening,
      width: Math.min(cols - opening.col, opening.width + widen),
    })),
  };
}

function buildCrusher(
  id: string,
  startZ: number,
  endZ: number,
  patterns: CrusherPattern[],
): CrusherConfig {
  const base: CrusherConfig = {
    id,
    brickSize: 1.6,
    cols: 35,
    rows: 4,
    depth: 1.2,
    startZ,
    endZ,
    completeSeconds: 0.6,
    patterns: [],
    colors: BRICK_COLORS,
  };
  return {
    ...base,
    patterns: sanitizePatterns(
      base,
      patterns.map((pattern) => tunePattern(pattern, TUNING, base.cols)),
    ),
  };
}

/** Section 1: teaches the gates. Slow, wide, long warning. */
const S1_PATTERNS: CrusherPattern[] = [
  {
    id: 'wide-gates',
    label: 'Three wide gates',
    openings: [
      { col: 4, width: 3, row: 0, height: 2 },
      { col: 16, width: 3, row: 0, height: 2 },
      { col: 28, width: 3, row: 0, height: 2 },
    ],
    speed: 3.3,
    warningSeconds: 4.2,
    countdownSeconds: 3,
    recoverySeconds: 2.4,
  },
  {
    id: 'centre-door',
    label: 'One big door',
    openings: [{ col: 14, width: 5, row: 0, height: 3 }],
    speed: 3.6,
    warningSeconds: 4,
    countdownSeconds: 3,
    recoverySeconds: 2.2,
  },
];

/** Section 2: fewer gates, faster, and the wall stops mid-sweep. */
const S2_PATTERNS: CrusherPattern[] = [
  {
    id: 'switchback',
    label: 'Moving gates',
    openings: [
      { col: 3, width: 3, row: 0, height: 2 },
      { col: 15, width: 3, row: 0, height: 2 },
      { col: 27, width: 3, row: 0, height: 2 },
    ],
    speed: 5.2,
    warningSeconds: 2.9,
    countdownSeconds: 3,
    recoverySeconds: 1.6,
    midPause: { at: 0.45, seconds: 0.9 },
  },
  {
    id: 'split-fast',
    label: 'Two tight gaps',
    openings: [
      { col: 6, width: 2, row: 0, height: 2 },
      { col: 26, width: 2, row: 0, height: 2 },
    ],
    speed: 6,
    warningSeconds: 2.7,
    countdownSeconds: 3,
    recoverySeconds: 1.5,
    midPause: { at: 0.62, seconds: 0.7 },
  },
  {
    id: 'four-doors',
    label: 'Four doors',
    openings: [
      { col: 2, width: 2, row: 0, height: 2 },
      { col: 11, width: 2, row: 0, height: 2 },
      { col: 21, width: 2, row: 0, height: 2 },
      { col: 31, width: 2, row: 0, height: 2 },
    ],
    speed: 4.7,
    warningSeconds: 3.1,
    countdownSeconds: 3,
    recoverySeconds: 1.8,
  },
  {
    id: 'lopsided',
    label: 'Lopsided wall',
    openings: [
      { col: 1, width: 4, row: 0, height: 2 },
      { col: 20, width: 3, row: 0, height: 2 },
      { col: 30, width: 2, row: 0, height: 2 },
    ],
    speed: 5.6,
    warningSeconds: 2.8,
    countdownSeconds: 2.8,
    recoverySeconds: 1.5,
    midPause: { at: 0.3, seconds: 0.6 },
  },
];

/** Section 5: the closing wall. Fewest gates, longest pauses. */
const S5_PATTERNS: CrusherPattern[] = [
  {
    id: 'last-gates',
    label: 'Last gates',
    openings: [
      { col: 5, width: 3, row: 0, height: 2 },
      { col: 17, width: 3, row: 0, height: 2 },
      { col: 29, width: 3, row: 0, height: 2 },
    ],
    speed: 5.4,
    warningSeconds: 3.3,
    countdownSeconds: 3,
    recoverySeconds: 2,
    midPause: { at: 0.55, seconds: 0.8 },
  },
  {
    id: 'one-door',
    label: 'Single door',
    openings: [{ col: 15, width: 4, row: 0, height: 2 }],
    speed: 4.9,
    warningSeconds: 3.7,
    countdownSeconds: 3,
    recoverySeconds: 2.2,
  },
];

export interface CrusherSite {
  id: string;
  section: number;
  accent: string;
  /** The wall wakes when the player is at or past this Z. */
  triggerZ: number;
  config: CrusherConfig;
}

export const CRUSHER_SITES: CrusherSite[] = [
  {
    id: 'wall-a',
    section: 1,
    accent: '#6fd1ff',
    triggerZ: 100,
    // Stops 8 units in front of the spawn so the first wall never arrives
    // before the player has had a moment to read it.
    config: buildCrusher('wall-a', 70, 88, S1_PATTERNS),
  },
  {
    id: 'wall-b',
    section: 2,
    accent: '#b98bff',
    triggerZ: 92,
    config: buildCrusher('wall-b', 30, 62, S2_PATTERNS),
  },
  {
    id: 'wall-c',
    section: 5,
    accent: '#ff5a5a',
    triggerZ: 0,
    config: buildCrusher('wall-c', -54, -30, S5_PATTERNS),
  },
];

/* ------------------------------------------------------------------ */
/* Hammer sites                                                        */
/* ------------------------------------------------------------------ */

function hammer(overrides: Partial<HammerSpec> & Pick<HammerSpec, 'id' | 'z'>): HammerSpec {
  return {
    ...HAMMER_DEFAULTS,
    label: 'Hammer',
    x: 0,
    periodSeconds: HAMMER_DEFAULTS.periodSeconds * TUNING.hammerPeriod,
    warmupSeconds: HAMMER_DEFAULTS.warmupSeconds * TUNING.hammerWarmup,
    ...overrides,
  };
}

export interface HammerSite {
  id: string;
  section: number;
  triggerZ: number;
  hammers: HammerSpec[];
}

export const HAMMER_SITES: HammerSite[] = [
  {
    id: 'hammers-s3',
    section: 3,
    triggerZ: 52,
    hammers: [
      hammer({ id: 'h1', z: 24, x: 0, periodSeconds: 3.6, phase: 0 }),
      hammer({ id: 'h2', z: 18, x: 6, periodSeconds: 3.2, phase: 0.35, amplitude: 0.95 }),
      hammer({ id: 'h3', z: 12, x: -6, periodSeconds: 3.4, phase: 0.7, amplitude: 0.95 }),
      hammer({
        id: 'r1',
        kind: 'rotator',
        label: 'Low sweeper',
        // Stops at Z 8 so its bar never reaches the collapsing floor at Z 0.
        z: 8,
        x: 0,
        periodSeconds: 2.9,
        phase: 0,
        beamLength: 8,
        beamHeight: 0.55,
        beamThickness: 0.55,
        accent: '#ff7a3a',
      }),
    ],
  },
  {
    id: 'hammers-s5',
    section: 5,
    triggerZ: -34,
    hammers: [
      hammer({ id: 'h4', z: -60, x: 0, periodSeconds: 3.1, phase: 0.2 }),
      hammer({ id: 'h5', z: -66, x: 4, periodSeconds: 2.8, phase: 0.6, amplitude: 0.95 }),
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Collapsing floor                                                    */
/* ------------------------------------------------------------------ */

export const FLOOR_ZONES: FloorZoneSpec[] = [
  {
    id: 'floor-s4',
    section: 4,
    startZ: 0,
    endZ: -26,
    rows: 4,
    cols: 6,
    collapseColumns: [
      [1, 2],
      [4, 5],
      [0, 1],
      [3, 4],
    ],
    periodSeconds: 7 * TUNING.floorCycle,
    warningSeconds: 1.25 * TUNING.floorWarning,
    fallSeconds: 0.35,
    goneSeconds: 2.2 * TUNING.floorGone,
    riseSeconds: 0.55,
    rowOffsetSeconds: 1.55,
    triggerZ: 14,
    accent: '#4de0c0',
  },
  {
    id: 'floor-s5',
    section: 5,
    startZ: -72,
    endZ: -78,
    rows: 2,
    cols: 6,
    collapseColumns: [
      [2, 3],
      [0, 5],
    ],
    periodSeconds: 5.6 * TUNING.floorCycle,
    warningSeconds: 1.1 * TUNING.floorWarning,
    fallSeconds: 0.3,
    goneSeconds: 1.7 * TUNING.floorGone,
    riseSeconds: 0.5,
    rowOffsetSeconds: 1.4,
    triggerZ: -58,
    accent: '#ff8a6a',
  },
];

/* ------------------------------------------------------------------ */
/* Derived helpers                                                     */
/* ------------------------------------------------------------------ */

export interface GroundSlab {
  startZ: number;
  endZ: number;
  centerZ: number;
  depth: number;
}

/** Solid ground between the collapsing zones. The zones are real holes. */
export function groundSlabs(): GroundSlab[] {
  const zones = [...FLOOR_ZONES].sort((a, b) => b.startZ - a.startZ);
  const slabs: GroundSlab[] = [];
  let cursor: number = PLATFORM.startZ;
  zones.forEach((zone) => {
    if (zone.startZ < cursor - 0.01) {
      slabs.push({
        startZ: cursor,
        endZ: zone.startZ,
        centerZ: (cursor + zone.startZ) / 2,
        depth: cursor - zone.startZ,
      });
    }
    cursor = Math.min(cursor, zone.endZ);
  });
  if (cursor > PLATFORM.endZ + 0.01) {
    slabs.push({
      startZ: cursor,
      endZ: PLATFORM.endZ,
      centerZ: (cursor + PLATFORM.endZ) / 2,
      depth: cursor - PLATFORM.endZ,
    });
  }
  return slabs;
}

/** Section for a player Z position. Always returns a section. */
export function sectionAtZ(z: number): CourseSection {
  if (z >= COURSE_SECTIONS[0].startZ) return COURSE_SECTIONS[0];
  for (const section of COURSE_SECTIONS) {
    if (z <= section.startZ && z > section.endZ) return section;
  }
  return COURSE_SECTIONS[COURSE_SECTIONS.length - 1];
}

/** 0 at the start line, 1 at the finish. */
export function courseProgress(z: number) {
  const start = COURSE.spawn.z;
  const end = COURSE.finishZ;
  return Math.max(0, Math.min(1, (start - z) / (start - end)));
}

export function crusherForSection(section: number) {
  return CRUSHER_SITES.find((site) => site.section === section);
}

export function hammerSiteForSection(section: number) {
  return HAMMER_SITES.find((site) => site.section === section);
}

export function floorZoneForSection(section: number) {
  return FLOOR_ZONES.find((zone) => zone.section === section);
}

/** Dev-time sanity pass. Throws on a course that cannot be survived. */
export function validateCourse(): string[] {
  const errors: string[] = [];
  CRUSHER_SITES.forEach((site) => {
    if (site.config.patterns.length === 0) errors.push(`[${site.id}] has no patterns`);
    if (Math.abs(crusherWidth(site.config) - PLATFORM.width) > 0.001) {
      errors.push(`[${site.id}] does not cover the platform width`);
    }
    // A wall starts on the far side and sweeps toward the player (+Z).
    if (site.config.startZ >= site.config.endZ) errors.push(`[${site.id}] runs the wrong way`);
  });
  HAMMER_SITES.forEach((site) => {
    if (site.hammers.length === 0) errors.push(`[${site.id}] has no hammers`);
    site.hammers.forEach((spec) => {
      errors.push(...validateHammer(spec, PLATFORM.width));
      if (spec.z > COURSE.platform.startZ || spec.z < COURSE.platform.endZ) {
        errors.push(`[hammer:${spec.id}] is off the platform`);
      }
    });
  });
  FLOOR_ZONES.forEach((zone) => {
    errors.push(...validateFloorZone(zone, PLATFORM.width));
  });
  COURSE_SECTIONS.forEach((section) => {
    if (section.startZ <= section.endZ) errors.push(`[${section.id}] runs the wrong way`);
  });
  return errors;
}

/** Runs at import time in development so a bad course fails loudly. */
const COURSE_ERRORS = validateCourse();
if (import.meta.env.DEV && COURSE_ERRORS.length > 0) {
  throw new Error(`Invalid course:\n${COURSE_ERRORS.join('\n')}`);
}

export const COURSE_IS_VALID = COURSE_ERRORS.length === 0;

/** Player reachability helper used by the debug API and tests. */
export const COURSE_REACH = {
  playerRadius: PLAYER.capsuleRadius,
  spawnZ: COURSE.spawn.z,
  finishZ: COURSE.finishZ,
} as const;
