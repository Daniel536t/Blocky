import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createRandom } from '../../systems/random';

interface CloudSpec {
  position: [number, number, number];
  blobs: { offset: [number, number, number]; size: [number, number, number] }[];
}

function Cloud({ spec }: { spec: CloudSpec }) {
  return (
    <group position={spec.position}>
      {spec.blobs.map((blob, index) => (
        <mesh key={index} position={blob.offset}>
          <boxGeometry args={blob.size} />
          <meshStandardMaterial color="#ffffff" roughness={1} emissive="#eaf6ff" emissiveIntensity={0.15} />
        </mesh>
      ))}
    </group>
  );
}

/** Drifting block clouds. Purely visual, no colliders. */
export function Clouds() {
  const group = useRef<THREE.Group>(null);
  const clouds = useMemo<CloudSpec[]>(() => {
    const random = createRandom(777);
    return Array.from({ length: 10 }, () => {
      const z = -160 + random() * 240;
      const x = (random() - 0.5) * 200;
      return {
        position: [x, 15 + random() * 12, z],
        blobs: Array.from({ length: 4 }, () => ({
          offset: [(random() - 0.5) * 16, (random() - 0.5) * 3, (random() - 0.5) * 10] as [
            number,
            number,
            number,
          ],
          size: [8 + random() * 12, 3 + random() * 3, 6 + random() * 8] as [number, number, number],
        })),
      };
    });
  }, []);

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.position.x = Math.sin(performance.now() / 60000) * 8;
    group.current.rotation.y += delta * 0.002;
  });

  return (
    <group ref={group}>
      {clouds.map((cloud, index) => (
        <Cloud key={index} spec={cloud} />
      ))}
    </group>
  );
}
