import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../../stores/gameStore';
import { playSound } from '../audio';

/**
 * Single source of truth for match timing. Runs inside the render loop so it
 * pauses automatically when the tab is throttled.
 */
export function GameClock() {
  const phase = useGameStore((state) => state.phase);
  const previousPhase = useRef(phase);

  useFrame((_, delta) => {
    const store = useGameStore.getState();
    // Match Rapier's max catch-up step so time stays in sync with physics.
    const dt = Math.min(delta, 0.5);
    if (store.phase === 'waiting') store.tickWaiting(dt);
    else if (store.phase === 'countdown') store.tickCountdown(dt);
    else if (store.phase === 'playing') store.tickClock(dt);
    else if (store.phase === 'obstacle_resolution') store.tickResolution(dt);
  });

  // One audio cue per round result, tied to the phase change, not a timer.
  useEffect(() => {
    const previous = previousPhase.current;
    previousPhase.current = phase;
    if (previous === phase) return;
    if (phase === 'obstacle_resolution') {
      if (useGameStore.getState().outcome === 'won') playSound('victory');
      else playSound('eliminate');
    }
  }, [phase]);

  return null;
}
