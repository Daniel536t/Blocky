import { COURSE, CRUSHER_SITES, COURSE_DIFFICULTY } from './course';
import type { Difficulty } from './difficulty';

export interface StageEnvironment {
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  grassLight: string;
  grassDark: string;
  grassBase: string;
  dirt: string;
  stone: string;
}

export interface PlatformConfig {
  width: number;
  depth: number;
  thickness: number;
  centerZ: number;
  startZ: number;
  endZ: number;
}

export interface StageDefinition {
  stage: number;
  totalStages: number;
  title: string;
  implemented: boolean;
  difficulty: Difficulty;
  environment: StageEnvironment;
  platform: PlatformConfig;
  spawn: { x: number; y: number; z: number };
  finishZ: number;
  roundSeconds: number;
  countdownSeconds: number;
  /** First crusher, kept for older callers and the debug API. */
  crusher: (typeof CRUSHER_SITES)[number]['config'];
}

export interface StageSummary {
  stage: number;
  title: string;
  implemented: boolean;
  difficulty: Difficulty;
}

const ENVIRONMENT: StageEnvironment = {
  skyTop: '#1f74cc',
  skyHorizon: '#a5dcff',
  fogColor: '#bfe6ff',
  fogNear: 70,
  fogFar: 210,
  grassLight: '#58cd49',
  grassDark: '#50c23f',
  grassBase: '#4fbe40',
  dirt: '#8a5a34',
  stone: '#8d94a3',
};

export const STAGE_1: StageDefinition = {
  stage: 1,
  totalStages: 5,
  title: 'The Five Trials',
  implemented: true,
  difficulty: COURSE_DIFFICULTY,
  environment: ENVIRONMENT,
  platform: COURSE.platform,
  spawn: COURSE.spawn,
  finishZ: COURSE.finishZ,
  roundSeconds: COURSE.roundSeconds,
  countdownSeconds: COURSE.countdownSeconds,
  crusher: CRUSHER_SITES[0].config,
};

/** Stages 2-5 are declared but not playable yet. */
export const STAGE_PLAN: StageSummary[] = [
  { stage: 1, title: 'The Five Trials', implemented: true, difficulty: 'normal' },
  { stage: 2, title: 'Double Trouble', implemented: false, difficulty: 'normal' },
  { stage: 3, title: 'The Gauntlet', implemented: false, difficulty: 'hard' },
  { stage: 4, title: 'Rising Tide', implemented: false, difficulty: 'hard' },
  { stage: 5, title: 'Final Crush', implemented: false, difficulty: 'hard' },
];

export const ACTIVE_STAGE: StageDefinition = STAGE_1;

const STAGE_BY_NUMBER = new Map<number, StageDefinition>([[STAGE_1.stage, STAGE_1]]);

/** Returns a stage only if it is actually implemented. */
export function getPlayableStage(stage: number): StageDefinition | undefined {
  const definition = STAGE_BY_NUMBER.get(stage);
  return definition?.implemented ? definition : undefined;
}

export type { Difficulty };
