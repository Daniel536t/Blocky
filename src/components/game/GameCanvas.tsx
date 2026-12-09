import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { GameScene } from './GameScene';

/**
 * WebGL + Rapier host. Kept separate from the HUD so the UI is a plain DOM tree.
 * `?lowfx=1` (development only) drops shadows and resolution for slow
 * software-rendered test browsers; it does not change gameplay.
 */
export function GameCanvas() {
  const lowFx =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('lowfx');
  return (
    <Canvas
      className="game-canvas"
      shadows={!lowFx}
      dpr={lowFx ? 1 : [1, 1.5]}
      flat
      camera={{ position: [-4, 8, 34], fov: 55, near: 0.1, far: 500 }}
      gl={{ antialias: !lowFx, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#8fd3ff']} />
      <Suspense fallback={null}>
        <Physics gravity={[0, -30, 0]} timeStep={1 / 60} interpolate>
          <GameScene />
        </Physics>
      </Suspense>
    </Canvas>
  );
}
