# BLOCK RUN — Phase 2.5 implementation plan

Stage 1 becomes one continuous course with five sections along the Z axis.
The player still runs from +Z to -Z. Everything stays on the current stack.

## Layout (world units, player runs toward -Z)

| Section | Z range | Hazard | Obstacle |
|---|---|---|---|
| 1 Warm-Up Wall | 96 → 68 | crusher A (70 → 94) | 2 gentle patterns, wide gates |
| 2 Wild Wall | 64 → 28 | crusher B (30 → 62) | 4 patterns, mid-sweep pauses, faster |
| 3 Hammer Alley | 28 → 2 | hammers at z 24, 17, 11 + low rotator at 6 | pendulum + jumpable sweeper |
| 4 Floor Falls | 2 → -28 | collapsing tiles 0 → -26 | 4 rows, 6 columns, warnings |
| 5 The Finale | -28 → -80 | crusher C (-54 → -30), hammers -60/-66, floor -72 → -78 | deliberate sequence |
| Finish | -88 | — | gate |

Platform: z 104 → -96, width 56, so the crusher still covers the full width.

## Systems

- `config/course.ts` — the five sections, every obstacle site, ground slabs, validation.
- `config/difficulty.ts` — easy / normal / hard tuning (speed, warning, interval, safe space,
  collapse timing, hammer timing, recovery).
- `systems/obstacles/crusherRunner.ts` — adds mid-sweep pauses and a reset guard.
- `systems/obstacles/hammerRunner.ts` — pure swing maths, warm-up ramp, head position.
- `systems/obstacles/floorRunner.ts` — pure warning / fall / gone / rise timeline per tile.
- `systems/obstacles/crusherRegistry.ts`, `threatRegistry.ts` — non-reactive HUD feeds.
- `systems/playerHit.ts` — knockback + stun; a second hit or a fall eliminates.
- `systems/shake.ts` — camera shake on heavy impacts.
- `stores/courseStore.ts` — current section, progress, completion toast.
- `stores/threatStore.ts` — nearest hazard for the HUD banner.

Each obstacle wakes when the player gets near (deterministic trigger Z), so a wall never
teleports onto the player and no timer overlaps another. Every obstacle pattern is
authored and validated; the app throws in development if a pattern is not survivable.

## Components

`CrusherWall` takes a site config (three instances), `HammerAlley` + `SwingHammer`,
`CollapsingFloor`, `CourseMarkers` (coloured arches), `CourseDirector` (section HUD),
`ObstacleBanner`, `SectionToast`.

## Verification

Typecheck + production build, then browser checks with the dev teleport probe:
section transitions, crusher gate passage, hammer knockback, tile collapse, finish,
restart, mobile layout, console. Pure runner logic also checked in Node.
