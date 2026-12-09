import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BallCollider,
  CuboidCollider,
  RigidBody,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import type { HammerSite } from '../../config/course';
import type { HammerSpec } from '../../config/obstacles';
import { hammerAngle, hammerHeadPosition, rotatorAngle, rotatorPush } from '../../config/obstacles';
import { useGameStore } from '../../stores/gameStore';
import { playSound } from '../../systems/audio';
import { addShake } from '../../systems/shake';
import { emitImpact } from '../../systems/impacts';
import { hitPlayer } from '../../systems/playerHit';
import { playerRuntime } from '../../systems/playerRuntime';
import { HammerClock, hammerRegistry } from '../../systems/obstacles/hammerRunner';
import { clearThreat, setThreat } from '../../systems/obstacles/threatRegistry';

function hit(kind: 'pendulum' | 'rotator', spec: HammerSpec, dirX: number, dirZ: number) {
  const landed = hitPlayer({
    dirX,
    dirZ,
    strength: spec.hitStrength,
    stun: spec.stunSeconds,
  });
  if (!landed) return;
  playSound('hammer');
  addShake(kind === 'rotator' ? 0.7 : 0.55);
  emitImpact({
    position: [playerRuntime.x, playerRuntime.y + 0.9, playerRuntime.z],
    colors: ['#ffe08a', '#ffb24a', '#ff7a3a', '#ffffff'],
    count: 14,
    speed: 6.5,
    size: 0.16,
    gravity: 16,
  });
}

/* ------------------------------------------------------------------ */
/* Pendulum                                                            */
/* ------------------------------------------------------------------ */

function PendulumHammer({ spec }: { spec: HammerSpec }) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const chainRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.PointLight>(null);
  const clock = useRef(new HammerClock());
  const swing = Math.sin(spec.amplitude) * spec.armLength;

  useEffect(() => {
    hammerRegistry.set(spec.id, { spec, clock: clock.current });
    return () => {
      hammerRegistry.delete(spec.id);
    };
  }, [spec]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.5);
    const active = clock.current.update(delta, playerRuntime.z, spec.z + 24);
    const time = clock.current.time;
    const angle = active ? hammerAngle(spec, time) : 0;
    const head = hammerHeadPosition(spec, time);
    const hx = active ? head.x : spec.x;
    const hy = active ? head.y : spec.pivotY - spec.armLength;

    if (bodyRef.current) {
      bodyRef.current.setNextKinematicTranslation({ x: hx, y: hy, z: spec.z });
    }
    if (chainRef.current) {
      chainRef.current.position.set(
        spec.x + (Math.sin(angle) * spec.armLength) / 2,
        spec.pivotY - (Math.cos(angle) * spec.armLength) / 2,
        spec.z,
      );
      chainRef.current.rotation.z = angle;
    }
    if (headRef.current) headRef.current.rotation.z = angle * 0.6;
    if (shadowRef.current) {
      const distance = Math.max(0, spec.pivotY - hy);
      shadowRef.current.position.set(hx, 0.035, spec.z);
      const scale = 1 + distance * 0.06;
      shadowRef.current.scale.set(scale, scale, 1);
      (shadowRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.34 - Math.min(0.18, distance * 0.02);
    }
    if (glowRef.current) {
      const low = Math.max(0, 1 - (hy - 1.2) / 2.6);
      glowRef.current.intensity = active ? 1.5 + low * 7 : 0.6;
    }
  });

  return (
    <group>
      {/* Gantry: two legs and a beam above the swing */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[spec.x + side * (swing + 2.4), spec.pivotY / 2 + 0.4, spec.z]}
          castShadow
        >
          <boxGeometry args={[0.7, spec.pivotY + 0.8, 0.7]} />
          <meshStandardMaterial color="#38425c" roughness={0.7} metalness={0.3} />
        </mesh>
      ))}
      <mesh position={[spec.x, spec.pivotY + 0.55, spec.z]} castShadow>
        <boxGeometry args={[(swing + 2.4) * 2 + 0.7, 0.7, 0.9]} />
        <meshStandardMaterial color="#48536f" roughness={0.65} metalness={0.35} />
      </mesh>

      {/* Chain */}
      <mesh ref={chainRef} castShadow>
        <boxGeometry args={[0.2, spec.armLength, 0.2]} />
        <meshStandardMaterial color="#9aa4b8" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Ground shadow: readability aid */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[spec.headRadius * 1.4, 16]} />
        <meshBasicMaterial color="#08131f" transparent opacity={0.3} depthWrite={false} />
      </mesh>

      {/* Swing path strip */}
      <mesh position={[spec.x, 0.025, spec.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[swing * 2 + 1.2, 1.4]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.28} depthWrite={false} />
      </mesh>

      <RigidBody
        ref={bodyRef}
        type="kinematicPosition"
        colliders={false}
        position={[spec.x, spec.pivotY - spec.armLength, spec.z]}
        userData={{ kind: 'hammer' }}
      >
        <BallCollider
          args={[spec.headRadius]}
          sensor
          onIntersectionEnter={(payload) => {
            const kind = (payload.other.rigidBody?.userData as { kind?: string } | undefined)?.kind;
            if (kind !== 'player' || useGameStore.getState().phase !== 'playing') return;
            const headX = bodyRef.current ? bodyRef.current.translation().x : spec.x;
            const dir = Math.sign(playerRuntime.x - headX) || 1;
            hit('pendulum', spec, dir * 0.85, 1);
          }}
        />
        <group ref={headRef}>
          <mesh castShadow>
            <boxGeometry args={[spec.headRadius * 2, spec.headRadius * 2, spec.headRadius * 2]} />
            <meshStandardMaterial color="#2f3a52" roughness={0.55} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0, spec.headRadius]}>
            <boxGeometry args={[spec.headRadius * 1.3, spec.headRadius * 0.5, 0.12]} />
            <meshStandardMaterial
              color={spec.accent}
              emissive={spec.accent}
              emissiveIntensity={1}
            />
          </mesh>
          <mesh position={[0, spec.headRadius, 0]}>
            <boxGeometry args={[spec.headRadius * 0.7, 0.2, spec.headRadius * 0.7]} />
            <meshStandardMaterial color="#9aa4b8" roughness={0.4} metalness={0.7} />
          </mesh>
        </group>
        <pointLight
          ref={glowRef}
          position={[0, -spec.headRadius - 0.2, 0]}
          color={spec.accent}
          intensity={2}
          distance={7}
        />
      </RigidBody>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Rotator                                                             */
/* ------------------------------------------------------------------ */

function RotatorHammer({ spec }: { spec: HammerSpec }) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const beamRef = useRef<THREE.Group>(null);
  const clock = useRef(new HammerClock());
  useEffect(() => {
    hammerRegistry.set(spec.id, { spec, clock: clock.current });
    return () => {
      hammerRegistry.delete(spec.id);
    };
  }, [spec]);
  const quaternion = useMemo(() => new THREE.Quaternion(), []);
  const axis = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.5);
    const active = clock.current.update(delta, playerRuntime.z, spec.z + 24);
    const angle = active ? rotatorAngle(spec, clock.current.time) : spec.phase * Math.PI * 2;
    if (bodyRef.current) {
      quaternion.setFromAxisAngle(axis, angle);
      bodyRef.current.setNextKinematicRotation({
        x: quaternion.x,
        y: quaternion.y,
        z: quaternion.z,
        w: quaternion.w,
      });
    }
    if (beamRef.current) beamRef.current.rotation.y = angle;
  });

  return (
    <group>
      <mesh position={[spec.x, 0.6, spec.z]} castShadow>
        <cylinderGeometry args={[0.55, 0.7, 1.2, 10]} />
        <meshStandardMaterial color="#48536f" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[spec.x, 0.03, spec.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[spec.beamLength + 1.2, 28]} />
        <meshBasicMaterial color={spec.accent} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <RigidBody
        ref={bodyRef}
        type="kinematicPosition"
        colliders={false}
        position={[spec.x, spec.beamHeight, spec.z]}
        userData={{ kind: 'hammer' }}
      >
        <CuboidCollider
          args={[spec.beamLength, spec.beamThickness / 2, spec.beamThickness / 2]}
          sensor
          onIntersectionEnter={(payload) => {
            const kind = (payload.other.rigidBody?.userData as { kind?: string } | undefined)?.kind;
            if (kind !== 'player' || useGameStore.getState().phase !== 'playing') return;
            const push = rotatorPush(beamRef.current?.rotation.y ?? 0);
            hit('rotator', spec, push.x, push.z);
          }}
        />
        <group ref={beamRef}>
          <mesh castShadow>
            <boxGeometry args={[spec.beamLength * 2, spec.beamThickness, spec.beamThickness]} />
            <meshStandardMaterial color="#2f3a52" roughness={0.5} metalness={0.45} />
          </mesh>
          <mesh position={[0, spec.beamThickness * 0.55, 0]}>
            <boxGeometry args={[spec.beamLength * 2, 0.07, 0.09]} />
            <meshStandardMaterial
              color={spec.accent}
              emissive={spec.accent}
              emissiveIntensity={1.1}
            />
          </mesh>
          {[-spec.beamLength, spec.beamLength].map((x) => (
            <mesh key={x} position={[x, 0, 0]} castShadow>
              <boxGeometry args={[0.9, 0.9, 0.9]} />
              <meshStandardMaterial
                color={spec.accent}
                emissive={spec.accent}
                emissiveIntensity={0.35}
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>
      </RigidBody>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Site                                                                */
/* ------------------------------------------------------------------ */

export function HammerAlley({ site }: { site: HammerSite }) {
  const pulse = useRef(0);

  // HUD feed: nearest hammer in this site.
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.5);
    let nearest = Number.POSITIVE_INFINITY;
    site.hammers.forEach((spec) => {
      const distance = playerRuntime.z - spec.z;
      if (distance < nearest) nearest = distance;
    });
    if (nearest > -4 && nearest < 26) {
      const tone = nearest < 9 ? 'active' : 'warning';
      setThreat(site.id, {
        id: site.id,
        kind: 'hammer',
        label: nearest < 9 ? 'HAMMER IN RANGE' : 'HAMMERS AHEAD',
        detail: 'Wait for the swing, or jump the low sweeper',
        tone,
        seconds: null,
        progress: null,
        distance: Math.max(0, nearest),
      });
      pulse.current += delta;
    } else {
      clearThreat(site.id);
    }
  });

  useEffect(() => () => clearThreat(site.id), [site.id]);

  return (
    <group>
      {site.hammers.map((spec) =>
        spec.kind === 'rotator' ? (
          <RotatorHammer key={spec.id} spec={spec} />
        ) : (
          <PendulumHammer key={spec.id} spec={spec} />
        ),
      )}
    </group>
  );
}


