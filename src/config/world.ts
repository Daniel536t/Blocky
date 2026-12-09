import type { StageInfo } from '../types/game';
import { ACTIVE_STAGE } from './stages';
import { COURSE } from './course';

/** World layout. Units are metres; the platform top surface is y = 0. */
export const WORLD = {
  platform: ACTIVE_STAGE.platform,
  spawn: ACTIVE_STAGE.spawn,
  finishZ: ACTIVE_STAGE.finishZ,
  /** Below this height the player is considered fallen. */
  killY: -12,
  fog: {
    color: ACTIVE_STAGE.environment.fogColor,
    near: ACTIVE_STAGE.environment.fogNear,
    far: ACTIVE_STAGE.environment.fogFar,
  },
} as const;

export const STAGE: StageInfo = {
  stage: ACTIVE_STAGE.stage,
  totalStages: ACTIVE_STAGE.totalStages,
  title: ACTIVE_STAGE.title,
};

export const MATCH = {
  countdownSeconds: ACTIVE_STAGE.countdownSeconds,
  roundSeconds: ACTIVE_STAGE.roundSeconds,
  /** Seconds the round result waits before the panel appears (spectator beat). */
  resolutionSeconds: COURSE.resolutionSeconds,
  /** Short pre-roll before the countdown starts. */
  waitingSeconds: COURSE.waitingSeconds,
} as const;
