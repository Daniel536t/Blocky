import type { FloorZoneSpec } from '../../config/obstacles';
import { floorTileState } from '../../config/obstacles';

/**
 * Clock for one collapsing floor zone. It wakes when the player gets close, so
 * the first tiles never collapse behind their back without a warning.
 */
export class FloorClock {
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

/** Dev/test registry: lets the browser probe inspect and control a floor. */
export const floorRegistry = new Map<string, { zone: FloorZoneSpec; clock: FloorClock }>();

/** Seconds until this row's next dangerous phase begins. */
export function secondsUntilCollapse(zone: FloorZoneSpec, row: number, time: number) {
  const period = Math.max(1, zone.periodSeconds);
  const local = (((time - row * zone.rowOffsetSeconds) % period) + period) % period;
  if (local < zone.warningSeconds) return 0;
  if (local < zone.warningSeconds + zone.fallSeconds + zone.goneSeconds + zone.riseSeconds) {
    return 0;
  }
  return period - local;
}

/** True when a row is currently unsafe at the given time. */
export function rowIsOpen(zone: FloorZoneSpec, row: number, time: number) {
  return floorTileState(zone, row, time).open;
}
