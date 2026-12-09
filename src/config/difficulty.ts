/**
 * Difficulty tuning. One place controls every obstacle, so the whole course
 * can be made easier or harder without touching pattern data.
 *
 * Multipliers are applied to authored base values. The result is validated
 * again, so even the "hard" preset can never produce an impossible attack.
 */
export type Difficulty = 'easy' | 'normal' | 'hard';

export interface DifficultyTuning {
  /** Multiplier on crusher travel speed. */
  crusherSpeed: number;
  /** Multiplier on crusher warning time (>1 = more warning). */
  crusherWarning: number;
  /** Multiplier on the gap between crusher attacks. */
  crusherRecovery: number;
  /** Extra brick columns added to every crusher opening (safe space). */
  safeSpaceBonus: number;
  /** Multiplier on hammer swing period (>1 = slower hammers). */
  hammerPeriod: number;
  /** Multiplier on hammer warm-up time. */
  hammerWarmup: number;
  /** Multiplier on the shaking warning before a floor tile drops. */
  floorWarning: number;
  /** Multiplier on the whole floor collapse cycle. */
  floorCycle: number;
  /** Multiplier on how long a tile stays missing. */
  floorGone: number;
  /** Multiplier on how long a tile stays solid between collapses. */
  floorRest: number;
}

export const DIFFICULTY_TUNING: Record<Difficulty, DifficultyTuning> = {
  easy: {
    crusherSpeed: 0.82,
    crusherWarning: 1.3,
    crusherRecovery: 1.35,
    safeSpaceBonus: 1,
    hammerPeriod: 1.25,
    hammerWarmup: 1.5,
    floorWarning: 1.45,
    floorCycle: 1.15,
    floorGone: 0.8,
    floorRest: 1.3,
  },
  normal: {
    crusherSpeed: 1,
    crusherWarning: 1,
    crusherRecovery: 1,
    safeSpaceBonus: 0,
    hammerPeriod: 1,
    hammerWarmup: 1,
    floorWarning: 1,
    floorCycle: 1,
    floorGone: 1,
    floorRest: 1,
  },
  hard: {
    crusherSpeed: 1.18,
    crusherWarning: 0.85,
    crusherRecovery: 0.8,
    safeSpaceBonus: 0,
    hammerPeriod: 0.84,
    hammerWarmup: 0.65,
    floorWarning: 0.72,
    floorCycle: 0.9,
    floorGone: 1.2,
    floorRest: 0.75,
  },
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  normal: 'Normal',
  hard: 'Hard',
};
