import { useMemo } from 'react';
import { WORLD } from '../../config/world';
import { createRandom } from '../../systems/random';

const halfWidth = WORLD.platform.width / 2;
const frontZ = WORLD.platform.centerZ + WORLD.platform.depth / 2;

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 2.2, 0.7]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2.9, 0]} castShadow>
        <boxGeometry args={[2.2, 1.5, 2.2]} />
        <meshStandardMaterial color="#3fae3a" roughness={0.9} />
      </mesh>
      <mesh position={[0.35, 3.8, 0.2]} castShadow>
        <boxGeometry args={[1.4, 1, 1.4]} />
        <meshStandardMaterial color="#4cc247" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Rock({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <boxGeometry args={[1.5, 1.1, 1.4]} />
      <meshStandardMaterial color="#9aa2ae" roughness={1} />
    </mesh>
  );
}

/** Trees, rocks and grass tufts framing the course. */
export function Decorations() {
  const scenery = useMemo(() => {
    const random = createRandom(90210);
    const trees: { position: [number, number, number]; scale: number }[] = [];
    const rocks: { position: [number, number, number]; scale: number }[] = [];
    const tufts: { position: [number, number, number]; height: number }[] = [];

    for (let i = 0; i < 14; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 26 - i * 5.4 + random() * 2;
      trees.push({
        position: [side * (halfWidth - 3 - random() * 2), 0, z],
        scale: 0.9 + random() * 0.6,
      });
    }

    for (let i = 0; i < 16; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = frontZ - 4 - random() * (WORLD.platform.depth - 10);
      rocks.push({
        position: [side * (halfWidth - 2.5 - random() * 3), 0.5, z],
        scale: 0.7 + random() * 1.1,
      });
    }

    for (let i = 0; i < 70; i += 1) {
      const x = (random() - 0.5) * (WORLD.platform.width - 8);
      const z = frontZ - 3 - random() * (WORLD.platform.depth - 8);
      // Keep the whole racing lane clear of tall clutter.
      if (Math.abs(x) < 21 && z < WORLD.platform.startZ && z > WORLD.platform.endZ) continue;
      tufts.push({ position: [x, 0, z], height: 0.35 + random() * 0.45 });
    }

    return { trees, rocks, tufts };
  }, []);

  return (
    <group>
      {scenery.trees.map((tree, index) => (
        <Tree key={index} position={tree.position} scale={tree.scale} />
      ))}
      {scenery.rocks.map((rock, index) => (
        <Rock key={index} position={rock.position} scale={rock.scale} />
      ))}
      {scenery.tufts.map((tuft, index) => (
        <group key={index} position={tuft.position}>
          <mesh position={[0, tuft.height / 2, 0]} castShadow>
            <boxGeometry args={[0.16, tuft.height, 0.16]} />
            <meshStandardMaterial color="#3aa531" roughness={1} />
          </mesh>
          <mesh position={[0.16, tuft.height / 2.6, 0.05]} rotation={[0, 0, 0.3]} castShadow>
            <boxGeometry args={[0.13, tuft.height * 0.8, 0.13]} />
            <meshStandardMaterial color="#47b53c" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* Stone kerb blocks along the long edges */}
      {Array.from({ length: 20 }, (_, index) => {
        const z = frontZ - 2 - index * ((WORLD.platform.depth - 4) / 19);
        return (
          <group key={`kerb-${index}`}>
            <mesh position={[-halfWidth + 0.7, 0.45, z]} castShadow receiveShadow>
              <boxGeometry args={[1.4, 0.9, 2.2]} />
              <meshStandardMaterial color={index % 2 === 0 ? '#9aa2ae' : '#a8b0ba'} roughness={1} />
            </mesh>
            <mesh position={[halfWidth - 0.7, 0.45, z]} castShadow receiveShadow>
              <boxGeometry args={[1.4, 0.9, 2.2]} />
              <meshStandardMaterial color={index % 2 === 0 ? '#a8b0ba' : '#9aa2ae'} roughness={1} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
