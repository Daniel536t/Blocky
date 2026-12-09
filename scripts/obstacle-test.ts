/**
 * Headless survivability checks for the Phase 2.5 course. Run with:
 *   npx esbuild scripts/obstacle-test.ts --bundle --platform=node --format=esm \
 *     --define:import.meta.env.DEV=false --outfile=/tmp/obstacle-test.mjs && node /tmp/obstacle-test.mjs
 */
import { COURSE, CRUSHER_SITES, FLOOR_ZONES, HAMMER_SITES, validateCourse } from '../src/config/course';
import { PLAYER } from '../src/config/player';
import { crusherWidth } from '../src/config/crusher';
import { hammerHeadPosition, hammerAngle, rotatorAngle } from '../src/systems/obstacles/hammerRunner';
import { createCrusherRunner } from '../src/systems/obstacles/crusherRunner';
import { floorTileState, floorTile } from '../src/config/obstacles';

let failures = 0;
const results: string[] = [];

function check(name: string, condition: boolean, detail = '') {
  if (!condition) failures += 1;
  results.push(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

/* 1. Course data ---------------------------------------------------- */
const errors = validateCourse();
check('course validates', errors.length === 0, errors.join('; '));

CRUSHER_SITES.forEach((site) => {
  check(
    `${site.id} covers full platform width`,
    Math.abs(crusherWidth(site.config) - COURSE.platform.width) < 0.001,
  );
});

/* 2. Crusher runner: full cycle, phase order, pause holds position ---- */
CRUSHER_SITES.forEach((site) => {
  const runner = createCrusherRunner(site.config);
  const seen: string[] = [];
  let previousPhase = runner.phase;
  let pauseStartZ: number | null = null;
  let pauseHeld = true;
  let maxProgress = 0;
  let activeSeconds = 0;
  let longestActive = 0;

  for (let step = 0; step < 40 / 0.05; step += 1) {
    runner.update(0.05);
    const snapshot = runner.snapshot;
    if (snapshot.phase !== previousPhase) {
      seen.push(snapshot.phase);
      previousPhase = snapshot.phase;
    }
    if (snapshot.paused) {
      if (pauseStartZ === null) pauseStartZ = snapshot.z;
      else if (Math.abs(snapshot.z - pauseStartZ) > 0.001) pauseHeld = false;
    } else {
      pauseStartZ = null;
    }
    maxProgress = Math.max(maxProgress, snapshot.progress);
    if (snapshot.phase === 'active') {
      activeSeconds += 0.05;
      longestActive = Math.max(longestActive, activeSeconds);
    } else {
      activeSeconds = 0;
    }
  }

  check(
    `${site.id} runs the full phase order`,
    ['warning', 'countdown', 'active', 'complete', 'recovery'].every((phase) => seen.includes(phase)),
    seen.join('>'),
  );
  check(`${site.id} reaches the end of its sweep`, maxProgress >= 0.999);
  check(`${site.id} pause holds the wall still`, pauseHeld);
  check(`${site.id} active phase is bounded`, longestActive < 20, `${longestActive.toFixed(1)}s`);

  // Every pattern must keep at least one gate wide enough for the player.
  site.config.patterns.forEach((pattern) => {
    const minGap = PLAYER.capsuleRadius * 2 + 0.6;
    const widest = Math.max(...pattern.openings.map((o) => o.width * site.config.brickSize));
    check(`${site.id}/${pattern.id} has a player-width gate`, widest >= minGap, `${widest.toFixed(2)}u`);
    check(
      `${site.id}/${pattern.id} warning is readable`,
      pattern.warningSeconds >= 2.2,
      `${pattern.warningSeconds}s`,
    );
  });
});

/* 3. Floor: a route always exists within the round time ---------------- */
function tileSolid(zone: (typeof FLOOR_ZONES)[number], row: number, col: number, t: number) {
  const state = floorTileState(zone, row, t);
  return !state.open && !zone.collapseColumns[row].includes(col);
}

function crossingTime(zone: (typeof FLOOR_ZONES)[number], startTime: number) {
  const depth = (zone.startZ - zone.endZ) / zone.rows;
  const rowTime = depth / PLAYER.moveSpeed;
  const period = zone.periodSeconds;
  let t = startTime;
  let waits = 0;
  for (let row = 0; row < zone.rows; row += 1) {
    let best = Number.POSITIVE_INFINITY;
    for (let col = 0; col < zone.cols; col += 1) {
      if (zone.collapseColumns[row].includes(col)) continue;
      for (let w = 0; w <= period; w += 0.05) {
        let ok = true;
        for (let k = 0; k <= rowTime; k += 0.05) {
          if (!tileSolid(zone, row, col, t + w + k)) {
            ok = false;
            break;
          }
        }
        if (ok) {
          best = Math.min(best, w);
          break;
        }
      }
    }
    if (!Number.isFinite(best)) return Number.POSITIVE_INFINITY;
    waits += best;
    t += rowTime + best;
  }
  return t - startTime + waits * 0;
}

FLOOR_ZONES.forEach((zone) => {
  const times = [0, 0.7, 1.9, 3.1, 4.4].map((offset) => crossingTime(zone, offset));
  check(
    `${zone.id} always has a crossing route`,
    times.every((value) => Number.isFinite(value)),
    times.map((v) => v.toFixed(1)).join(', '),
  );
  check(
    `${zone.id} crossing fits in 22s from any phase`,
    times.every((value) => value < 22),
    `worst ${Math.max(...times).toFixed(1)}s`,
  );

  // No tile may be missing for more than 45% of its cycle.
  let openSamples = 0;
  const samples = Math.round(zone.periodSeconds / 0.05);
  for (let i = 0; i < samples; i += 1) {
    if (floorTileState(zone, 0, i * 0.05).open) openSamples += 1;
  }
  check(
    `${zone.id} tiles spend most of the cycle solid`,
    openSamples / samples < 0.5,
    `${((openSamples / samples) * 100).toFixed(0)}% open`,
  );

  // Geometry: tiles sit on the platform and cover the zone without gaps.
  const first = floorTile(zone, 0, 0, COURSE.platform.width);
  const last = floorTile(zone, zone.rows - 1, zone.cols - 1, COURSE.platform.width);
  check(`${zone.id} tiles stay inside the platform`, Math.abs(first.x) < 28 && Math.abs(last.x) < 28);
  check(`${zone.id} zone depth is covered`, Math.abs(zone.startZ - zone.endZ - zone.rows * first.depth) < 0.01);
});

/* 4. Hammers: threat exists, a safe lane always exists ----------------- */
HAMMER_SITES.forEach((site) => {
  site.hammers.forEach((spec) => {
    let lowestHead = Number.POSITIVE_INFINITY;
    let highestHead = 0;
    let maxSweep = 0;
    for (let t = 0; t < 24; t += 0.02) {
      if (spec.kind === 'pendulum') {
        const head = hammerHeadPosition(spec, t);
        lowestHead = Math.min(lowestHead, head.y);
        highestHead = Math.max(highestHead, head.y);
        maxSweep = Math.max(maxSweep, Math.abs(head.x));
      } else {
        maxSweep = Math.max(maxSweep, spec.beamLength);
      }
    }
    const clearance = 28 - (maxSweep + (spec.kind === 'pendulum' ? spec.headRadius : 1));
    check(`${spec.id} leaves a safe lane`, clearance > 1.2, `${clearance.toFixed(1)}u clear`);
    if (spec.kind === 'pendulum') {
      check(
        `${spec.id} head can actually hit a player`,
        lowestHead - spec.headRadius < 2.3,
        `lowest ${(lowestHead - spec.headRadius).toFixed(2)}u`,
      );
      check(`${spec.id} head does not scrape the floor`, lowestHead - spec.headRadius > 0.2);
      check(`${spec.id} swing reaches readable height`, highestHead > 3.5);
    } else {
      check(
        `${spec.id} sweeper bar is jumpable`,
        spec.beamHeight + spec.beamThickness / 2 < 1.2,
        `${(spec.beamHeight + spec.beamThickness / 2).toFixed(2)}u tall`,
      );
    }
    // Swing is periodic and does not jump (no teleporting head).
    if (spec.kind === 'pendulum') {
      let maxStep = 0;
      let previous = hammerAngle(spec, 2);
      for (let t = 2.05; t < 8; t += 0.05) {
        const angle = hammerAngle(spec, t);
        maxStep = Math.max(maxStep, Math.abs(angle - previous));
        previous = angle;
      }
      check(`${spec.id} swings smoothly`, maxStep < 0.6, `max ${maxStep.toFixed(2)} rad/50ms`);
    } else {
      let maxStep = 0;
      let previous = rotatorAngle(spec, 2);
      for (let t = 2.05; t < 8; t += 0.05) {
        maxStep = Math.max(maxStep, Math.abs(rotatorAngle(spec, t) - previous));
        previous = rotatorAngle(spec, t);
      }
      check(`${spec.id} rotates smoothly`, maxStep < 0.5, `max ${maxStep.toFixed(2)} rad/50ms`);
    }
  });
});

/* 5. Time budget ------------------------------------------------------- */
const runDistance = COURSE.spawn.z - COURSE.finishZ;
const runSeconds = runDistance / PLAYER.moveSpeed;
const estimate = runSeconds + 13 + 13 + 12 + 22 + 12 + 8 + 12;
check(
  'course fits the round timer with margin',
  estimate < COURSE.roundSeconds,
  `${estimate.toFixed(0)}s of ${COURSE.roundSeconds}s`,
);

/* Report --------------------------------------------------------------- */
console.log(results.join('\n'));
console.log(`\n${results.length - failures}/${results.length} checks passed.`);
if (failures > 0) {
  console.error(`${failures} FAILED`);
  process.exit(1);
}
