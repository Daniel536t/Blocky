import type { CrusherRunner, CrusherSnapshot } from './crusherRunner';

/**
 * Non-reactive readings from every mounted crusher wall. The HUD, the danger
 * overlay and the debug API read from here, so no obstacle state lives in
 * React state and no extra renders happen per frame.
 */
export interface CrusherReading {
  id: string;
  section: number;
  z: number;
  snapshot: CrusherSnapshot;
  /** Player Z minus wall Z: positive means the wall is ahead (lower Z). */
  distance: number;
  active: boolean;
}

const readings = new Map<string, CrusherReading>();
const runners = new Map<string, CrusherRunner>();

export function registerCrusherRunner(id: string, runner: CrusherRunner) {
  runners.set(id, runner);
}

export function unregisterCrusherRunner(id: string) {
  runners.delete(id);
}

export function crusherRunnerById(id: string) {
  return runners.get(id) ?? null;
}

export function crusherRunners() {
  return [...runners.entries()].map(([id, runner]) => ({ id, runner }));
}

export function setCrusherReading(id: string, reading: CrusherReading) {
  readings.set(id, reading);
}

export function clearCrusherReading(id: string) {
  readings.delete(id);
}

export function crusherReadings(): CrusherReading[] {
  return [...readings.values()];
}

/** The wall closest to the player, preferring one that is ahead. */
export function nearestCrusher(playerZ: number): CrusherReading | null {
  let best: CrusherReading | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  readings.forEach((reading) => {
    const ahead = playerZ - reading.z;
    const score = ahead >= -2 ? Math.abs(ahead) : Math.abs(ahead) + 4;
    if (score < bestScore) {
      bestScore = score;
      best = reading;
    }
  });
  return best;
}

export function crusherInSection(section: number): CrusherReading | null {
  let found: CrusherReading | null = null;
  readings.forEach((reading) => {
    if (reading.section === section) found = reading;
  });
  return found;
}

export function resetCrusherReadings() {
  readings.clear();
}
