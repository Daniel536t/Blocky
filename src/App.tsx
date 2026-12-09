import { useEffect } from 'react';
import { ErrorBoundary } from './components/game/ErrorBoundary';
import { GameCanvas } from './components/game/GameCanvas';
import { Hud } from './components/ui/Hud';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { audio } from './systems/audio';

export default function App() {
  useKeyboardControls();

  // Browsers only allow audio after a gesture. Try once, then keep the
  // listeners harmless until the context exists.
  useEffect(() => {
    const unlock = () => {
      audio.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return (
    <div className="app">
      <ErrorBoundary>
        <GameCanvas />
      </ErrorBoundary>
      <Hud />
    </div>
  );
}
