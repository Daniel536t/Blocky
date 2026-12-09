type SoundName =
  | 'countdown'
  | 'go'
  | 'jump'
  | 'land'
  | 'warning'
  | 'alarm'
  | 'crusher'
  | 'eliminate'
  | 'victory'
  | 'hammer'
  | 'collapse'
  | 'section'
  | 'ui';

const STORAGE_KEY = 'blockrun.muted';

function readMuted() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeMuted(muted: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Storage can be blocked; the mute still works for this session.
  }
}

/**
 * Tiny synthesised sound engine. Uses no external assets, so everything is
 * original. All calls are safe when WebAudio is missing or blocked.
 */
class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = typeof window === 'undefined' ? false : readMuted();
  private broken = false;

  get isMuted() {
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    writeMuted(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) {
          this.broken = true;
          return null;
        }
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      this.broken = true;
      return null;
    }
  }

  private tone(
    ctx: AudioContext,
    options: {
      type: OscillatorType;
      from: number;
      to?: number;
      duration: number;
      gain?: number;
      delay?: number;
    },
  ) {
    const now = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.type;
    osc.frequency.setValueAtTime(options.from, now);
    if (options.to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.to), now + options.duration);
    }
    const peak = options.gain ?? 0.2;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);
    osc.connect(gain);
    gain.connect(this.master!);
    osc.start(now);
    osc.stop(now + options.duration + 0.03);
  }

  play(name: SoundName) {
    if (this.muted || this.broken) return;
    // Never create the audio context before a user gesture: that only earns
    // an autoplay warning. App.tsx calls unlock() on the first input.
    if (!this.ctx) return;
    const ctx = this.unlock();
    if (!ctx || !this.master) return;
    switch (name) {
      case 'countdown':
        this.tone(ctx, { type: 'square', from: 620, to: 620, duration: 0.09, gain: 0.12 });
        break;
      case 'go':
        this.tone(ctx, { type: 'square', from: 880, to: 1320, duration: 0.22, gain: 0.16 });
        break;
      case 'jump':
        this.tone(ctx, { type: 'sine', from: 320, to: 640, duration: 0.14, gain: 0.16 });
        break;
      case 'land':
        this.tone(ctx, { type: 'triangle', from: 150, to: 60, duration: 0.1, gain: 0.2 });
        break;
      case 'warning':
        this.tone(ctx, { type: 'sawtooth', from: 240, to: 240, duration: 0.16, gain: 0.14 });
        this.tone(ctx, { type: 'sawtooth', from: 240, to: 240, duration: 0.16, gain: 0.14, delay: 0.26 });
        break;
      case 'alarm':
        this.tone(ctx, { type: 'square', from: 440, to: 440, duration: 0.07, gain: 0.1 });
        break;
      case 'crusher':
        this.tone(ctx, { type: 'sawtooth', from: 90, to: 55, duration: 0.7, gain: 0.22 });
        this.tone(ctx, { type: 'sawtooth', from: 120, to: 70, duration: 0.55, gain: 0.14, delay: 0.05 });
        break;
      case 'eliminate':
        this.tone(ctx, { type: 'sawtooth', from: 260, to: 55, duration: 0.55, gain: 0.2 });
        this.tone(ctx, { type: 'triangle', from: 160, to: 40, duration: 0.5, gain: 0.16, delay: 0.05 });
        break;
      case 'hammer':
        // Metal whoosh, then a heavy bonk.
        this.tone(ctx, { type: 'sawtooth', from: 520, to: 180, duration: 0.16, gain: 0.12 });
        this.tone(ctx, { type: 'square', from: 150, to: 62, duration: 0.24, gain: 0.24, delay: 0.09 });
        this.tone(ctx, { type: 'triangle', from: 320, to: 90, duration: 0.3, gain: 0.12, delay: 0.1 });
        break;
      case 'collapse':
        this.tone(ctx, { type: 'sawtooth', from: 90, to: 34, duration: 0.5, gain: 0.16 });
        this.tone(ctx, { type: 'square', from: 70, to: 28, duration: 0.35, gain: 0.1, delay: 0.06 });
        break;
      case 'section':
        [660, 880].forEach((frequency, index) => {
          this.tone(ctx, {
            type: 'triangle',
            from: frequency,
            to: frequency,
            duration: 0.16,
            gain: 0.13,
            delay: index * 0.1,
          });
        });
        break;
      case 'victory':
        [523, 659, 784, 1046].forEach((frequency, index) => {
          this.tone(ctx, {
            type: 'triangle',
            from: frequency,
            to: frequency,
            duration: 0.2,
            gain: 0.16,
            delay: index * 0.12,
          });
        });
        break;
      case 'ui':
        this.tone(ctx, { type: 'square', from: 700, duration: 0.05, gain: 0.08 });
        break;
      default:
        break;
    }
  }
}

export const audio = new GameAudio();
export function playSound(name: SoundName) {
  audio.play(name);
}
