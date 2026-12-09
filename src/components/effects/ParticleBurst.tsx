import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BurstSpec {
  position: [number, number, number];
  colors: string[];
  count: number;
  speed: number;
  size: number;
  gravity: number;
}

interface Particle {
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
}

/** Short-lived block debris / confetti. One component per burst. */
export function ParticleBurst({ spec }: { spec: BurstSpec }) {
  const group = useRef<THREE.Group>(null);
  const elapsed = useRef(0);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: spec.count }, () => {
        const angle = Math.random() * Math.PI * 2;
        const lift = 0.5 + Math.random() * 1.1;
        const speed = spec.speed * (0.35 + Math.random() * 0.8);
        return {
          velocity: new THREE.Vector3(
            Math.cos(angle) * speed,
            lift * speed,
            Math.sin(angle) * speed,
          ),
          spin: new THREE.Vector3(
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8,
          ),
        };
      }),
    [spec],
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);
    elapsed.current += delta;
    const life = Math.min(1, elapsed.current / 1.25);
    particles.forEach((particle, index) => {
      const mesh = meshes.current[index];
      if (!mesh) return;
      particle.velocity.y -= spec.gravity * delta;
      mesh.position.addScaledVector(particle.velocity, delta);
      mesh.rotation.x += particle.spin.x * delta;
      mesh.rotation.y += particle.spin.y * delta;
      mesh.rotation.z += particle.spin.z * delta;
      const scale = Math.max(0.01, 1 - life);
      mesh.scale.setScalar(scale);
    });
    if (group.current) group.current.visible = life < 1;
  });

  return (
    <group ref={group} position={spec.position}>
      {particles.map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            meshes.current[index] = mesh;
          }}
        >
          <boxGeometry args={[spec.size, spec.size, spec.size]} />
          <meshStandardMaterial
            color={spec.colors[index % spec.colors.length]}
            emissive={spec.colors[index % spec.colors.length]}
            emissiveIntensity={0.45}
            roughness={0.5}
            transparent
            opacity={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}
