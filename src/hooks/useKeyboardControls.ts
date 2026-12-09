import { useEffect } from 'react';
import { useGameStore } from '../stores/gameStore';
import { useInputStore } from '../stores/inputStore';

const KEY_MAP: Record<string, 'forward' | 'backward' | 'left' | 'right'> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const HANDLED = new Set([...Object.keys(KEY_MAP), 'Space', 'KeyR']);

/** Desktop keyboard controls: WASD/arrows, Space to jump, R to restart. */
export function useKeyboardControls() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!HANDLED.has(event.code)) return;

      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      event.preventDefault();
      if (event.repeat) return;

      const moveKey = KEY_MAP[event.code];
      if (moveKey) {
        useInputStore.getState().setKey(moveKey, true);
        return;
      }
      if (event.code === 'Space') {
        useInputStore.getState().requestJump();
        return;
      }
      if (event.code === 'KeyR') {
        // Restart is only meaningful once the round has ended.
        if (useGameStore.getState().phase === 'finished') {
          useGameStore.getState().restart();
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const moveKey = KEY_MAP[event.code];
      if (moveKey) useInputStore.getState().setKey(moveKey, false);
      if (event.code === 'Space') useInputStore.getState().releaseJump();
    };

    const onBlur = () => {
      useInputStore.getState().reset();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
