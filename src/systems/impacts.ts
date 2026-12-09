/**
 * Tiny impact bus. Obstacles publish a burst; the effects layer draws it. Kept
 * outside React so an obstacle never re-renders the scene on a hit.
 */
export interface ImpactBurst {
  position: [number, number, number];
  colors: string[];
  count: number;
  speed: number;
  size: number;
  gravity: number;
}

type Listener = (burst: ImpactBurst) => void;
const listeners = new Set<Listener>();

export function emitImpact(burst: ImpactBurst) {
  listeners.forEach((listener) => listener(burst));
}

export function onImpact(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
