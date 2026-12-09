import { useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { ACTIVE_STAGE } from '../../config/stages';
import { useGameStore } from '../../stores/gameStore';

/** Checkered banner made of boxes so it needs no texture assets. */
function CheckerBanner({ width, y, z }: { width: number; y: number; z: number }) {
  const tiles = useMemo(() => {
    const tile = 0.9;
    const count = Math.floor(width / tile);
    return Array.from({ length: count }, (_, index) => ({
      x: -width / 2 + tile / 2 + index * tile,
      row: 0,
      dark: index % 2 === 0,
    })).concat(
      Array.from({ length: count }, (_, index) => ({
        x: -width / 2 + tile / 2 + index * tile,
        row: 1,
        dark: index % 2 === 1,
      })),
    ) as { x: number; row: number; dark: boolean }[];
  }, [width]);

  return (
    <group position={[0, y, z]}>
      {tiles.map((tile, index) => (
        <mesh key={index} position={[tile.x, tile.row === 0 ? 0.45 : -0.45, 0]} castShadow>
          <boxGeometry args={[0.9, 0.9, 0.35]} />
          <meshStandardMaterial color={tile.dark ? '#18202f' : '#f8fafc'} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function FinishZone() {
  const win = useGameStore((state) => state.win);
  const z = ACTIVE_STAGE.finishZ;

  return (
    <group>
      {/* Golden gate */}
      <group>
        {[-9, 9].map((x) => (
          <group key={x} position={[x, 0, z]}>
            <mesh position={[0, 4.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.4, 9, 1.4]} />
              <meshStandardMaterial color="#f7b32b" roughness={0.45} metalness={0.15} />
            </mesh>
            <mesh position={[0, 9.3, 0]} castShadow>
              <boxGeometry args={[2, 0.7, 2]} />
              <meshStandardMaterial color="#ffd166" roughness={0.4} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 9.6, z]} castShadow>
          <boxGeometry args={[20, 0.7, 1.6]} />
          <meshStandardMaterial color="#f7b32b" roughness={0.45} />
        </mesh>
        <CheckerBanner width={16} y={9.1} z={z} />
      </group>

      {/* Glowing floor sheet under the gate */}
      <mesh position={[0, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 7]} />
        <meshStandardMaterial color="#ffe38a" emissive="#ffcf4d" emissiveIntensity={0.45} />
      </mesh>

      <pointLight position={[0, 4, z + 1]} intensity={18} distance={26} color="#ffe9a8" />

      {/* Trigger volume spanning the gate */}
      <RigidBody type="fixed" colliders={false} position={[0, 3, z]} userData={{ kind: 'trigger' }}>
        <CuboidCollider
          args={[8.6, 3, 1.5]}
          sensor
          onIntersectionEnter={(payload) => {
            const kind = (payload.other.rigidBody?.userData as { kind?: string } | undefined)?.kind;
            if (kind === 'player') win();
          }}
        />
      </RigidBody>
    </group>
  );
}
