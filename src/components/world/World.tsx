import { ACTIVE_STAGE } from '../../config/stages';
import { WORLD } from '../../config/world';
import { Clouds } from './Clouds';
import { Decorations } from './Decorations';
import { FloatingIslands } from './FloatingIslands';
import { GrassPlatform } from './GrassPlatform';
import { SkyGradient } from './SkyGradient';

export function WorldLighting() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#cfe9ff', '#6fbf4a', 0.85]} />
      <directionalLight
        position={[38, 52, 26]}
        intensity={2.1}
        color="#fff6e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
      />
      <SkyGradient
        top={ACTIVE_STAGE.environment.skyTop}
        horizon={ACTIVE_STAGE.environment.skyHorizon}
      />
      <fog attach="fog" args={[WORLD.fog.color, WORLD.fog.near, WORLD.fog.far]} />
    </>
  );
}

export function World() {
  return (
    <group>
      <GrassPlatform />
      <Decorations />
      <FloatingIslands />
      <Clouds />
    </group>
  );
}
