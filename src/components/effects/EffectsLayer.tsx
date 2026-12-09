import { useEffect, useRef, useState } from 'react';
import { ACTIVE_STAGE } from '../../config/stages';
import { useGameStore } from '../../stores/gameStore';
import { playerRuntime } from '../../systems/playerRuntime';
import { onImpact } from '../../systems/impacts';
import { ParticleBurst } from './ParticleBurst';

interface Burst {
  id: number;
  position: [number, number, number];
  colors: string[];
  count: number;
  speed: number;
  size: number;
  gravity: number;
}

/** Hard cap so a wall of hammers cannot flood the scene with particles. */
const MAX_BURSTS = 5;

/**
 * Elimination debris, finish confetti and hammer sparks. React state holds only
 * the active bursts; each burst cleans itself up after 1.6 seconds.
 */
export function EffectsLayer() {
  const phase = useGameStore((state) => state.phase);
  const outcome = useGameStore((state) => state.outcome);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextId = useRef(0);

  const addBurst = (burst: Omit<Burst, 'id'>) => {
    const id = nextId.current;
    nextId.current += 1;
    setBursts((current) => [...current.slice(-(MAX_BURSTS - 1)), { ...burst, id }]);
    window.setTimeout(() => {
      setBursts((current) => current.filter((item) => item.id !== id));
    }, 1600);
  };

  useEffect(() => {
    if (phase !== 'obstacle_resolution' || !outcome) return;
    if (outcome === 'won') {
      addBurst({
        position: [0, 6.5, ACTIVE_STAGE.finishZ],
        colors: ['#ffd24a', '#63d94f', '#2f7ef7', '#ffffff', '#ff8f3a'],
        count: 40,
        speed: 9,
        size: 0.24,
        gravity: 9,
      });
    } else {
      addBurst({
        position: [playerRuntime.x, Math.max(playerRuntime.y, 0.8), playerRuntime.z],
        colors: ['#ff4d4d', '#ff8f3a', '#c92a2a', '#f6c9a0', '#ffd24a'],
        count: 26,
        speed: 7,
        size: 0.19,
        gravity: 18,
      });
    }
  }, [phase, outcome]);

  // Hammer impacts arrive through a small bus, not through React props.
  useEffect(() => onImpact((burst) => addBurst(burst)), []);

  return (
    <group>
      {bursts.map((burst) => (
        <ParticleBurst key={burst.id} spec={burst} />
      ))}
    </group>
  );
}
