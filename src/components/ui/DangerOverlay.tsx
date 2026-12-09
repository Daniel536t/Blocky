import { useEffect, useRef } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { playerRuntime } from '../../systems/playerRuntime';
import { nearestCrusher } from '../../systems/obstacles/crusherRegistry';
import { nearestThreat } from '../../systems/obstacles/threatRegistry';

/**
 * Red screen edges that grow as the nearest hazard gets close. Runs on its own
 * animation frame and writes CSS directly, so it never re-renders React.
 */
export function DangerOverlay() {
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const state = useGameStore.getState();
      let threat = 0;
      if (state.phase === 'playing') {
        const crusher = nearestCrusher(playerRuntime.z);
        if (crusher && crusher.snapshot.active) {
          const gap = playerRuntime.z - crusher.z;
          if (gap > 0 && gap < 9) threat = Math.max(threat, 1 - gap / 9);
        }
        const nearest = nearestThreat(14);
        if (nearest) {
          const closeness = 1 - nearest.distance / 14;
          threat = Math.max(threat, nearest.tone === 'active' ? 0.3 + closeness * 0.5 : closeness * 0.2);
        }
      }
      if (overlay.current) {
        overlay.current.style.opacity = (threat * 0.85).toFixed(3);
        overlay.current.dataset.active = threat > 0.35 ? 'true' : 'false';
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={overlay} className="danger-overlay" aria-hidden="true">
      <span className="danger-overlay__label">DANGER — KEEP MOVING</span>
    </div>
  );
}
