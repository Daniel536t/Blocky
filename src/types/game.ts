/**
 * Shared game types. These are kept plain and serialisable so that a
 * Colyseus room schema can mirror them 1:1 in a later phase.
 */

/**
 * Explicit round lifecycle:
 * WAITING -> COUNTDOWN -> PLAYING -> OBSTACLE_RESOLUTION -> FINISHED
 */
export type GamePhase =
  | 'waiting'
  | 'countdown'
  | 'playing'
  | 'obstacle_resolution'
  | 'finished';

export type RoundOutcome = 'won' | 'lost';

export type EliminationReason = 'crusher' | 'fall' | 'timeout';

/**
 * Authoritative player status. A future server will own these fields.
 */
export type PlayerStatus = 'alive' | 'eliminated' | 'finished';

export interface StageInfo {
  stage: number;
  totalStages: number;
  title: string;
}

export interface PlayerSnapshot {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  speed: number;
  status: PlayerStatus;
}

export interface ObstacleDefinition {
  /** Unique id, e.g. "crusher" */
  id: string;
  /** Free-form tuning values so new obstacles can reuse the runner. */
  config: Record<string, number | number[] | string>;
}
