import { useMemo } from 'react';
import { createRandom } from '../../systems/random';

interface IslandSpec {
  position: [number, number, number];
  scale: number;
  tree: boolean;
  waterfall: boolean;
}

function Island({ spec }: { spec: IslandSpec }) {
  const { position, scale, tree, waterfall } = spec;
  return (
    <group position={position} scale={scale}>
      {/* Grass cap */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[12, 1.6, 10]} />
        <meshStandardMaterial color="#57c94a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[10.4, 0.8, 8.6]} />
        <meshStandardMaterial color="#63d653" roughness={0.95} />
      </mesh>
      {/* Dirt and stone underside */}
      <mesh position={[0, -2.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.6, 3.2, 8.6]} />
        <meshStandardMaterial color="#8a5a34" roughness={1} />
      </mesh>
      <mesh position={[0, -5, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[8.2, 3, 6.6]} />
        <meshStandardMaterial color="#8d94a3" roughness={1} />
      </mesh>
      <mesh position={[0.4, -7.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 2, 4]} />
        <meshStandardMaterial color="#7a8291" roughness={1} />
      </mesh>

      {tree && (
        <group position={[-2, 1.2, -1]}>
          <mesh position={[0, 2, 0]} castShadow>
            <boxGeometry args={[0.9, 4, 0.9]} />
            <meshStandardMaterial color="#8a5a2b" roughness={0.95} />
          </mesh>
          <mesh position={[0, 4.8, 0]} castShadow>
            <boxGeometry args={[3.4, 2.4, 3.4]} />
            <meshStandardMaterial color="#3fae3a" roughness={0.9} />
          </mesh>
          <mesh position={[0.7, 6.6, 0.4]} castShadow>
            <boxGeometry args={[2, 1.6, 2]} />
            <meshStandardMaterial color="#4cc247" roughness={0.9} />
          </mesh>
        </group>
      )}

      {waterfall && (
        <group position={[3.6, 0, 4.4]}>
          <mesh position={[0, -3, 0]}>
            <boxGeometry args={[3, 8, 0.4]} />
            <meshStandardMaterial color="#5cc8ff" transparent opacity={0.75} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Distant floating islands that frame the sky. */
export function FloatingIslands() {
  const islands = useMemo<IslandSpec[]>(() => {
    const random = createRandom(4242);
    return [
      { position: [-32, 1.5, 4], scale: 0.6, tree: true, waterfall: true },
      { position: [33, 2.5, -10], scale: 0.55, tree: true, waterfall: false },
      { position: [-44, 6, -26], scale: 0.9, tree: true, waterfall: true },
      { position: [46, 9, 16], scale: 0.75, tree: true, waterfall: false },
      { position: [-38, 14, -64], scale: 0.8, tree: false, waterfall: false },
      { position: [40, 4, -40], scale: 0.7, tree: true, waterfall: false },
      { position: [-52, 18, 34], scale: 0.6, tree: false, waterfall: true },
      { position: [22, 22, -100], scale: 0.9, tree: true, waterfall: false },
      { position: [-24, 26, -120], scale: 0.7, tree: false, waterfall: false },
      { position: [58, 16, -76], scale: 0.65, tree: true, waterfall: false },
    ].map((island) => ({
      ...island,
      position: [
        island.position[0] + (random() - 0.5) * 4,
        island.position[1],
        island.position[2],
      ] as [number, number, number],
    }));
  }, []);

  return (
    <group>
      {islands.map((island, index) => (
        <Island key={index} spec={island} />
      ))}
    </group>
  );
}
