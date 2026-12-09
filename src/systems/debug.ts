/**
 * Read/write dev inspection channel (development builds only). Used by the
 * browser tests and handy when tuning the course; never exposed in production.
 */
import {
  COURSE,
  COURSE_IS_VALID,
  COURSE_SECTIONS,
  CRUSHER_SITES,
  FLOOR_ZONES,
  HAMMER_SITES,
  validateCourse,
} from '../config/course';
import { floorTileState } from '../config/obstacles';
import { useGameStore } from '../stores/gameStore';
import { useCourseStore } from '../stores/courseStore';
import { useInputStore } from '../stores/inputStore';
import { playerRuntime } from './playerRuntime';
import { playerHit } from './playerHit';
import {
  crusherInSection,
  crusherReadings,
  crusherRunnerById,
  crusherRunners,
} from './obstacles/crusherRegistry';
import { hammerHeadPosition, hammerRegistry } from './obstacles/hammerRunner';
import { floorRegistry } from './obstacles/floorRunner';
import { nearestThreat } from './obstacles/threatRegistry';

interface DebugApi {
  state: () => ReturnType<typeof useGameStore.getState>;
  player: () => typeof playerRuntime;
  hit: () => { count: number; stun: number; invuln: number };
  stage: () => {
    stage: number;
    title: string;
    sections: typeof COURSE_SECTIONS;
    valid: boolean;
    errors: string[];
  };
  course: () => {
    section: number;
    title: string;
    progress: number;
    spawnZ: number;
    finishZ: number;
    roundSeconds: number;
  };
  crushers: () => {
    id: string;
    section: number;
    phase: string;
    z: number;
    pattern: string;
    progress: number;
    paused: boolean;
    distance: number;
  }[];
  crusherInSection: (section: number) => {
    id: string;
    phase: string;
    z: number;
    pattern: string;
  } | null;
  forceCrusher: (id: string, patternIndex: number, progress: number) => boolean;
  hammers: () => {
    id: string;
    kind: string;
    z: number;
    x: number;
    active: boolean;
    time: number;
    head: { x: number; y: number; z: number } | null;
  }[];
  setHammerTime: (id: string, time: number) => boolean;
  floors: () => {
    id: string;
    active: boolean;
    time: number;
    rows: { row: number; phase: string; open: boolean; safe: number[] }[];
  }[];
  setFloorTime: (id: string, time: number) => boolean;
  threats: () => ReturnType<typeof nearestThreat>;
  teleport: (x: number, y: number, z: number) => void;
  jumps: () => number;
  body: () => { x: number; y: number; z: number; vy: number; type: number } | null;
  peakY: () => number;
  resetPeak: () => void;
  input: () => ReturnType<typeof useInputStore.getState>;
  camera: () => { x: number; y: number; z: number } | null;
  restart: () => void;
}

let jumpCount = 0;
let peakY = 0;
let teleportFn: ((x: number, y: number, z: number) => void) | null = null;
let bodyProbe: DebugApi['body'] | null = null;
let cameraProbe: DebugApi['camera'] | null = null;

export function registerBodyProbe(fn: DebugApi['body']) {
  bodyProbe = fn;
}

export function recordJump() {
  jumpCount += 1;
}

export function recordHeight(y: number) {
  if (y > peakY) peakY = y;
}

export function registerTeleport(fn: (x: number, y: number, z: number) => void) {
  teleportFn = fn;
}

export function registerCameraProbe(fn: DebugApi['camera']) {
  cameraProbe = fn;
}

function sectionOf(z: number) {
  return COURSE_SECTIONS.find((section) => z <= section.startZ && z > section.endZ) ??
    COURSE_SECTIONS[COURSE_SECTIONS.length - 1];
}

export function installDebugApi() {
  if (!import.meta.env.DEV) return;
  const api: DebugApi = {
    state: () => useGameStore.getState(),
    player: () => ({ ...playerRuntime }),
    hit: () => ({ count: playerHit.count, stun: playerHit.stun, invuln: playerHit.invuln }),
    stage: () => ({
      stage: 1,
      title: 'The Five Trials',
      sections: COURSE_SECTIONS,
      valid: COURSE_IS_VALID,
      errors: validateCourse(),
    }),
    course: () => {
      const course = useCourseStore.getState();
      return {
        section: course.section,
        title: course.title,
        progress: course.progress,
        spawnZ: COURSE.spawn.z,
        finishZ: COURSE.finishZ,
        roundSeconds: COURSE.roundSeconds,
      };
    },
    crushers: () =>
      crusherReadings().map((reading) => ({
        id: reading.id,
        section: reading.section,
        phase: reading.snapshot.phase,
        z: reading.snapshot.z,
        pattern: reading.snapshot.pattern.id,
        progress: reading.snapshot.progress,
        paused: reading.snapshot.paused,
        distance: reading.distance,
      })),
    crusherInSection: (section) => {
      const reading = crusherInSection(section);
      if (!reading) return null;
      return {
        id: reading.id,
        phase: reading.snapshot.phase,
        z: reading.snapshot.z,
        pattern: reading.snapshot.pattern.id,
      };
    },
    forceCrusher: (id, patternIndex, progress) => {
      const runner = crusherRunnerById(id);
      if (!runner) return false;
      runner.forceProgress(patternIndex, progress);
      return true;
    },
    hammers: () =>
      [...hammerRegistry.entries()].map(([id, entry]) => {
        const head =
          entry.spec.kind === 'pendulum' ? hammerHeadPosition(entry.spec, entry.clock.time) : null;
        return {
          id,
          kind: entry.spec.kind,
          z: entry.spec.z,
          x: entry.spec.x,
          active: entry.clock.active,
          time: entry.clock.time,
          head: head ? { x: head.x, y: head.y, z: head.z } : null,
        };
      }),
    setHammerTime: (id, time) => {
      const entry = hammerRegistry.get(id);
      if (!entry) return false;
      entry.clock.active = true;
      entry.clock.time = time;
      return true;
    },
    floors: () =>
      [...floorRegistry.entries()].map(([id, entry]) => ({
        id,
        active: entry.clock.active,
        time: entry.clock.time,
        rows: Array.from({ length: entry.zone.rows }, (_, row) => {
          const state = floorTileState(entry.zone, row, entry.clock.time);
          return {
            row,
            phase: state.phase,
            open: state.open,
            safe: Array.from({ length: entry.zone.cols }, (_, col) => col).filter(
              (col) => !(entry.zone.collapseColumns[row] ?? []).includes(col),
            ),
          };
        }),
      })),
    setFloorTime: (id, time) => {
      const entry = floorRegistry.get(id);
      if (!entry) return false;
      entry.clock.active = true;
      entry.clock.time = time;
      return true;
    },
    threats: () => nearestThreat(60),
    teleport: (x, y, z) => teleportFn?.(x, y, z),
    jumps: () => jumpCount,
    body: () => (bodyProbe ? bodyProbe() : null),
    peakY: () => peakY,
    resetPeak: () => {
      peakY = 0;
    },
    input: () => useInputStore.getState(),
    camera: () => (cameraProbe ? cameraProbe() : null),
    restart: () => useGameStore.getState().restart(),
  };
  (window as unknown as { __BLOCK_RUN__?: DebugApi }).__BLOCK_RUN__ = api;
}

export { sectionOf, CRUSHER_SITES, HAMMER_SITES, FLOOR_ZONES, crusherRunners };
