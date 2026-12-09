import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAYER } from '../../config/player';

export interface PlayerMotion {
  speed: number;
  grounded: boolean;
  verticalSpeed: number;
  /** Seconds since the last landing. */
  landTimer: number;
  /** Seconds spent in the air. */
  airTime: number;
  /** Knocked back by a hammer: arms up, dizzy wobble. */
  stunned: boolean;
}

const C = PLAYER.colors;

/**
 * Block-built humanoid. Origin sits at the feet. Animation is driven by a
 * mutable motion channel so it never triggers React renders.
 */
export function PlayerModel({ motion }: { motion: React.RefObject<PlayerMotion> }) {
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Mesh>(null);
  const walkPhase = useRef(0);

  useFrame((state, delta) => {
    const current = motion.current;
    if (!current) return;
    const speed = current.speed;
    const grounded = current.grounded;
    const stride = Math.min(speed / PLAYER.moveSpeed, 1);

    walkPhase.current += delta * (5 + stride * 8) * Math.max(stride, 0.001);

    const swing = stride > 0.05 ? Math.sin(walkPhase.current) * 0.8 * stride : 0;
    const idle = Math.sin(state.clock.elapsedTime * 2.1) * 0.035;

    if (grounded) {
      if (leftLeg.current) leftLeg.current.rotation.x = swing + idle;
      if (rightLeg.current) rightLeg.current.rotation.x = -swing + idle;
      if (leftArm.current) leftArm.current.rotation.x = -swing * 0.9 - idle;
      if (rightArm.current) rightArm.current.rotation.x = swing * 0.9 - idle;
    } else {
      // Tucked jump pose: one knee up, arms lifted.
      const rise = Math.min(1, current.airTime * 6);
      if (leftLeg.current) leftLeg.current.rotation.x = -0.55 * rise;
      if (rightLeg.current) rightLeg.current.rotation.x = 0.35 * rise;
      if (leftArm.current) leftArm.current.rotation.x = -1.25 * rise;
      if (rightArm.current) rightArm.current.rotation.x = -1.25 * rise;
    }

    if (torso.current) {
      const lean = grounded ? -stride * 0.16 : -0.05;
      torso.current.rotation.x += (lean - torso.current.rotation.x) * Math.min(1, delta * 12);
    }

    if (current.stunned) {
      // Dizzy: arms up, head wobble. Short and readable, not a cutscene.
      if (leftArm.current) leftArm.current.rotation.x = -2.3;
      if (rightArm.current) rightArm.current.rotation.x = -2.3;
      if (leftLeg.current) leftLeg.current.rotation.x = 0.3;
      if (rightLeg.current) rightLeg.current.rotation.x = -0.3;
    }

    if (body.current) {
      body.current.rotation.z = current.stunned
        ? Math.sin(state.clock.elapsedTime * 17) * 0.28
        : body.current.rotation.z * 0.82;
      // Squash after landing, stretch while jumping.
      const landing = Math.max(0, 1 - current.landTimer / 0.22);
      const airborne = grounded ? 0 : Math.min(0.08, current.verticalSpeed * 0.012);
      const targetY = 1 - landing * 0.16 + airborne;
      const targetXZ = 1 + landing * 0.08 - airborne * 0.5;
      const k = Math.min(1, delta * 18);
      body.current.scale.y += (targetY - body.current.scale.y) * k;
      body.current.scale.x += (targetXZ - body.current.scale.x) * k;
      body.current.scale.z += (targetXZ - body.current.scale.z) * k;
      body.current.position.y = grounded
        ? Math.abs(Math.sin(state.clock.elapsedTime * 2.1)) * 0.012
        : 0;
    }

    if (marker.current) {
      marker.current.position.y = 2.25 + Math.sin(state.clock.elapsedTime * 2.6) * 0.06;
      marker.current.rotation.y += delta * 1.4;
    }
  });

  return (
    <group ref={body}>
      {/* Legs (pivot at the hip) */}
      <group ref={leftLeg} position={[-0.18, 0.76, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.66, 0.3]} />
          <meshStandardMaterial color={C.legs} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.7, -0.05]} castShadow>
          <boxGeometry args={[0.3, 0.14, 0.4]} />
          <meshStandardMaterial color={C.shoes} roughness={0.6} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.18, 0.76, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.66, 0.3]} />
          <meshStandardMaterial color={C.legs} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.7, -0.05]} castShadow>
          <boxGeometry args={[0.3, 0.14, 0.4]} />
          <meshStandardMaterial color={C.shoes} roughness={0.6} />
        </mesh>
      </group>

      <group ref={torso}>
        {/* Torso */}
        <mesh position={[0, 1.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.62, 0.4]} />
          <meshStandardMaterial color={C.torso} roughness={0.6} />
        </mesh>
        {/* Emissive chest badge: makes the character easy to spot. */}
        <mesh position={[0, 1.1, -0.215]}>
          <boxGeometry args={[0.26, 0.26, 0.03]} />
          <meshStandardMaterial
            color={C.trim}
            emissive={C.trim}
            emissiveIntensity={0.55}
            roughness={0.3}
          />
        </mesh>
        {/* Shoulder trim */}
        <mesh position={[0, 1.33, 0]}>
          <boxGeometry args={[0.74, 0.08, 0.42]} />
          <meshStandardMaterial color={C.trim} roughness={0.4} metalness={0.15} />
        </mesh>
      </group>

      {/* Arms (pivot at the shoulder) */}
      <group ref={leftArm} position={[-0.47, 1.3, 0]}>
        <mesh position={[0, -0.26, 0]} castShadow>
          <boxGeometry args={[0.2, 0.52, 0.26]} />
          <meshStandardMaterial color={C.sleeves} roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.56, 0]} castShadow>
          <boxGeometry args={[0.18, 0.14, 0.24]} />
          <meshStandardMaterial color={C.skin} roughness={0.7} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.47, 1.3, 0]}>
        <mesh position={[0, -0.26, 0]} castShadow>
          <boxGeometry args={[0.2, 0.52, 0.26]} />
          <meshStandardMaterial color={C.sleeves} roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.56, 0]} castShadow>
          <boxGeometry args={[0.18, 0.14, 0.24]} />
          <meshStandardMaterial color={C.skin} roughness={0.7} />
        </mesh>
      </group>

      {/* Head */}
      <mesh position={[0, 1.58, 0]} castShadow>
        <boxGeometry args={[0.46, 0.46, 0.46]} />
        <meshStandardMaterial color={C.skin} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.82, 0.02]} castShadow>
        <boxGeometry args={[0.5, 0.12, 0.5]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.72, 0.19]} castShadow>
        <boxGeometry args={[0.5, 0.24, 0.14]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} />
      </mesh>

      {/* Eyes on the front (-Z) face */}
      <mesh position={[-0.11, 1.62, -0.235]}>
        <boxGeometry args={[0.07, 0.09, 0.02]} />
        <meshStandardMaterial color="#1b2438" />
      </mesh>
      <mesh position={[0.11, 1.62, -0.235]}>
        <boxGeometry args={[0.07, 0.09, 0.02]} />
        <meshStandardMaterial color="#1b2438" />
      </mesh>

      {/* Floating player marker: readable above the crowd. */}
      <mesh ref={marker} position={[0, 2.25, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.2, 0.2, 0.2]} />
        <meshStandardMaterial
          color={C.trim}
          emissive={C.trim}
          emissiveIntensity={0.9}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}
