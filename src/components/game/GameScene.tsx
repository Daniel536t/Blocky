import { useGameStore } from '../../stores/gameStore';
import { FLOOR_ZONES, HAMMER_SITES, CRUSHER_SITES } from '../../config/course';
import { FollowCamera } from '../camera/FollowCamera';
import { EffectsLayer } from '../effects/EffectsLayer';
import { FinishZone } from '../finish/FinishZone';
import { CollapsingFloor } from '../obstacles/CollapsingFloor';
import { CrusherWall } from '../obstacles/CrusherWall';
import { HammerAlley } from '../obstacles/HammerAlley';
import { Player } from '../player/Player';
import { CourseMarkers } from '../world/CourseMarkers';
import { World, WorldLighting } from '../world/World';
import { GameClock } from '../../systems/countdown/GameClock';
import { DebugProbe } from './DebugProbe';
import { CourseDirector } from './CourseDirector';

/**
 * Scene graph only. Gameplay systems (clock, obstacle runners, player) live in
 * /systems and /stores; this file just puts them in the world.
 */
export function GameScene() {
  const runId = useGameStore((state) => state.runId);

  return (
    <>
      <GameClock />
      <CourseDirector />
      <WorldLighting />
      <World />
      <CourseMarkers />
      <FinishZone />
      <Player key={`player-${runId}`} />
      {CRUSHER_SITES.map((site) => (
        <CrusherWall key={`wall-${site.id}-${runId}`} site={site} />
      ))}
      {HAMMER_SITES.map((site) => (
        <HammerAlley key={`hammers-${site.id}-${runId}`} site={site} />
      ))}
      {FLOOR_ZONES.map((zone) => (
        <CollapsingFloor key={`floor-${zone.id}-${runId}`} zone={zone} />
      ))}
      <EffectsLayer key={`effects-${runId}`} />
      <FollowCamera key={`camera-${runId}`} />
      {import.meta.env.DEV && <DebugProbe />}
    </>
  );
}
