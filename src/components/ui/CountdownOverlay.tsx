import { useEffect, useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { playSound } from '../../systems/audio';

/** Big 3-2-1-GO presentation for the pre-match countdown. */
export function CountdownOverlay() {
  const phase = useGameStore((state) => state.phase);
  const countdown = useGameStore((state) => Math.ceil(state.countdown));
  const [showGo, setShowGo] = useState(false);
  const value = Math.max(1, Math.ceil(countdown));

  useEffect(() => {
    if (phase !== 'playing') return;
    setShowGo(true);
    playSound('go');
    const timer = window.setTimeout(() => setShowGo(false), 900);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'countdown') playSound('countdown');
  }, [phase, value]);

  if (phase === 'countdown') {
    return (
      <div className="countdown">
        <div key={value} className="countdown__number">
          {value}
        </div>
        <p className="countdown__label">GET READY!</p>
      </div>
    );
  }

  if (showGo && phase === 'playing') {
    return (
      <div className="countdown">
        <div className="countdown__number countdown__number--go">GO!</div>
      </div>
    );
  }

  return null;
}
