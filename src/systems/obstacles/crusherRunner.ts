import type { CrusherConfig, CrusherPattern } from '../../config/crusher';
import { crusherTravelTime } from '../../config/crusher';

/**
 * Warning -> countdown -> activation -> movement (optional mid-pause) ->
 * complete -> recovery. Pure data machine, driven by one delta per frame from
 * the wall component. Nothing here touches React or the renderer.
 */
export type CrusherPhase =
  | 'idle'
  | 'warning'
  | 'countdown'
  | 'active'
  | 'complete'
  | 'recovery';

export interface CrusherSnapshot {
  phase: CrusherPhase;
  patternIndex: number;
  pattern: CrusherPattern;
  /** Whole seconds left in the current phase (warning or countdown). */
  secondsLeft: number;
  /** Wall centre Z in world units. */
  z: number;
  /** 0..1 progress through the active sweep (pauses hold it). */
  progress: number;
  /** True while the wall is stopped mid-sweep. */
  paused: boolean;
  /** True once the player has been given the whole warning. */
  active: boolean;
}

export class CrusherRunner {
  phase: CrusherPhase = 'idle';
  patternIndex = 0;
  z: number;
  progress = 0;
  paused = false;
  private timer = 0;
  private pauseTimer = 0;
  private pauseUsed = false;

  constructor(
    private readonly config: CrusherConfig,
    /** Optional guard: return false to postpone the reset teleport. */
    private readonly resetGuard?: () => boolean,
  ) {
    this.z = config.startZ;
  }

  get configRef() {
    return this.config;
  }

  get pattern(): CrusherPattern {
    return this.config.patterns[this.patternIndex] ?? this.config.patterns[0];
  }

  reset() {
    this.phase = 'idle';
    this.patternIndex = 0;
    this.timer = 0;
    this.pauseTimer = 0;
    this.pauseUsed = false;
    this.progress = 0;
    this.paused = false;
    this.z = this.config.startZ;
  }

  /** Advance the attack sequence. `dt` is already clamped by the caller. */
  update(dt: number) {
    const pattern = this.pattern;
    switch (this.phase) {
      case 'idle': {
        this.timer += dt;
        if (this.timer >= 0.35) {
          this.phase = 'warning';
          this.timer = 0;
        }
        break;
      }
      case 'warning': {
        this.timer += dt;
        if (this.timer >= pattern.warningSeconds) {
          this.phase = 'countdown';
          this.timer = 0;
          this.z = this.config.startZ;
          this.progress = 0;
        }
        break;
      }
      case 'countdown': {
        this.timer += dt;
        if (this.timer >= pattern.countdownSeconds) {
          this.phase = 'active';
          this.timer = 0;
          this.progress = 0;
          this.pauseUsed = false;
          this.paused = false;
        }
        break;
      }
      case 'active': {
        const travel = crusherTravelTime(this.config, pattern);
        if (this.paused) {
          this.pauseTimer += dt;
          if (this.pauseTimer >= (pattern.midPause?.seconds ?? 0)) {
            this.paused = false;
            this.pauseTimer = 0;
          }
          break;
        }
        this.progress = Math.min(1, this.progress + dt / travel);
        const pause = pattern.midPause;
        if (pause && !this.pauseUsed && this.progress >= pause.at) {
          this.pauseUsed = true;
          this.paused = true;
          this.pauseTimer = 0;
        }
        this.z = this.config.startZ + (this.config.endZ - this.config.startZ) * this.progress;
        if (this.progress >= 1) {
          this.phase = 'complete';
          this.timer = 0;
          this.paused = false;
        }
        break;
      }
      case 'complete': {
        this.timer += dt;
        if (this.timer >= this.config.completeSeconds) {
          this.phase = 'recovery';
          this.timer = 0;
        }
        break;
      }
      case 'recovery': {
        this.timer += dt;
        if (this.timer >= pattern.recoverySeconds) {
          // Never teleport the wall onto the player: wait for a clear spot.
          if (this.resetGuard && !this.resetGuard()) break;
          this.z = this.config.startZ;
          this.progress = 0;
          this.paused = false;
          this.pauseUsed = false;
          this.patternIndex = (this.patternIndex + 1) % this.config.patterns.length;
          this.phase = 'warning';
          this.timer = 0;
        }
        break;
      }
      default:
        break;
    }
  }

  /** Development/test helper: jump straight to a pattern and start moving. */
  forcePattern(index: number, active = false) {
    if (index < 0 || index >= this.config.patterns.length) return;
    this.patternIndex = index;
    this.phase = active ? 'active' : 'warning';
    this.timer = 0;
    this.progress = 0;
    this.paused = false;
    this.pauseUsed = false;
    this.z = this.config.startZ;
  }

  /** Test helper: park the wall at a given point of the sweep. */
  forceProgress(index: number, progress: number) {
    if (index < 0 || index >= this.config.patterns.length) return;
    this.patternIndex = index;
    this.phase = 'active';
    this.progress = Math.max(0, Math.min(1, progress));
    this.paused = false;
    this.pauseUsed = true;
    this.timer = 0;
    this.z = this.config.startZ + (this.config.endZ - this.config.startZ) * this.progress;
  }

  get snapshot(): CrusherSnapshot {
    const pattern = this.pattern;
    let secondsLeft = 0;
    if (this.phase === 'warning') {
      secondsLeft = Math.max(0, Math.ceil(pattern.warningSeconds - this.timer));
    } else if (this.phase === 'countdown') {
      secondsLeft = Math.max(0, Math.ceil(pattern.countdownSeconds - this.timer));
    }
    return {
      phase: this.phase,
      patternIndex: this.patternIndex,
      pattern,
      secondsLeft,
      z: this.z,
      progress: this.progress,
      paused: this.paused,
      active: this.phase === 'active',
    };
  }
}

export function createCrusherRunner(config: CrusherConfig, resetGuard?: () => boolean) {
  return new CrusherRunner(config, resetGuard);
}
