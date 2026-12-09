import { create } from 'zustand';
import { MATCH } from '../config/world';
import { useInputStore } from './inputStore';
import type { EliminationReason, GamePhase, RoundOutcome } from '../types/game';

interface GameState {
  phase: GamePhase;
  /** Countdown seconds remaining (float); the HUD shows the ceiling. */
  countdown: number;
  timeLeft: number;
  /** Seconds survived in the current round. */
  elapsed: number;
  /** Incremented on every restart. Remounts player + obstacles. */
  runId: number;
  eliminationReason: EliminationReason | null;
  outcome: RoundOutcome | null;
  /** 0 while eliminated / finished, 1 while the player can act. */
  survivors: number;
  alive: boolean;
  /** Deepest section reached in this run (1-5) for the result panel. */
  sectionReached: number;

  tickWaiting: (dt: number) => void;
  tickCountdown: (dt: number) => void;
  tickClock: (dt: number) => void;
  tickResolution: (dt: number) => void;
  win: () => void;
  eliminate: (reason: EliminationReason) => void;
  reachSection: (section: number) => void;
  restart: () => void;
}

const initialRun = {
  phase: 'waiting' as GamePhase,
  countdown: MATCH.countdownSeconds,
  timeLeft: MATCH.roundSeconds,
  elapsed: 0,
  eliminationReason: null as EliminationReason | null,
  outcome: null as RoundOutcome | null,
  survivors: 1,
  alive: true,
  sectionReached: 1,
};

let resolutionTimer = 0;

export const useGameStore = create<GameState>((set, get) => ({
  ...initialRun,
  runId: 0,

  tickWaiting: (dt) => {
    if (get().phase !== 'waiting') return;
    resolutionTimer += dt;
    if (resolutionTimer >= MATCH.waitingSeconds) {
      resolutionTimer = 0;
      set({ phase: 'countdown' });
    }
  },

  tickCountdown: (dt) => {
    if (get().phase !== 'countdown') return;
    const next = get().countdown - dt;
    if (next <= 0) {
      // Drop any jump queued during the countdown.
      useInputStore.getState().consumeJump();
      set({ countdown: 0, phase: 'playing' });
    } else {
      set({ countdown: next });
    }
  },

  tickClock: (dt) => {
    if (get().phase !== 'playing') return;
    const next = get().timeLeft - dt;
    if (next <= 0) {
      get().eliminate('timeout');
    } else {
      set({ timeLeft: next, elapsed: get().elapsed + dt });
    }
  },

  tickResolution: (dt) => {
    if (get().phase !== 'obstacle_resolution') return;
    resolutionTimer += dt;
    if (resolutionTimer >= MATCH.resolutionSeconds) {
      resolutionTimer = 0;
      set({ phase: 'finished' });
    }
  },

  win: () => {
    if (get().phase !== 'playing') return;
    resolutionTimer = 0;
    set({
      phase: 'obstacle_resolution',
      outcome: 'won',
      alive: false,
      survivors: 0,
    });
    useInputStore.getState().reset();
  },

  eliminate: (reason) => {
    if (get().phase !== 'playing') return;
    resolutionTimer = 0;
    set({
      phase: 'obstacle_resolution',
      outcome: 'lost',
      eliminationReason: reason,
      alive: false,
      survivors: 0,
    });
    useInputStore.getState().reset();
  },

  reachSection: (section) => {
    if (section <= get().sectionReached) return;
    set({ sectionReached: section });
  },

  restart: () => {
    resolutionTimer = 0;
    useInputStore.getState().reset();
    set((state) => ({ ...initialRun, runId: state.runId + 1 }));
  },
}));
