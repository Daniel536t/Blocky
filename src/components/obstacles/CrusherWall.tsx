import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { CrusherSite } from '../../config/course';
import { crusherHeight, crusherWidth, type CrusherPattern } from '../../config/crusher';
import { useGameStore } from '../../stores/gameStore';
import { useCourseStore } from '../../stores/courseStore';
import { playSound } from '../../systems/audio';
import { addShake } from '../../systems/shake';
import { playerRuntime } from '../../systems/playerRuntime';
import { buildBricks } from '../../systems/obstacles/crusherLayout';
import { createCrusherRunner } from '../../systems/obstacles/crusherRunner';
import {
  clearCrusherReading,
  registerCrusherRunner,
  setCrusherReading,
  unregisterCrusherRunner,
} from '../../systems/obstacles/crusherRegistry';
import { clearThreat, setThreat } from '../../systems/obstacles/threatRegistry';

const LAMP_X = [-20, -10, 0, 10, 20];

/**
 * A moving brick wall with real holes. Every brick is a solid sensor collider:
 * touching one eliminates the player, and the holes are empty so players inside
 * one pass through untouched.
 *
 * One instance per crusher site. The attack sequence lives in CrusherRunner:
 * warning lights -> countdown -> movement (with mid-sweep pauses) -> complete
 * -> recovery. A wall only wakes when the player gets close, so it can never
 * teleport into a player who is still far away.
 */
export function CrusherWall({ site }: { site: CrusherSite }) {
  const CONFIG = site.config;
  const WIDTH = crusherWidth(CONFIG);
  const HEIGHT = crusherHeight(CONFIG);

  const bodyRef = useRef<RapierRigidBody>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const lampsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const lampLights = useRef<THREE.PointLight[]>([]);
  const safeTimer = useRef(0);
  const activated = useRef(false);
  const previousPhase = useRef<string>('idle');
  const previousBeat = useRef(-1);
  const [pattern, setPattern] = useState<CrusherPattern>(CONFIG.patterns[0]);

  const runner = useMemo(
    () =>
      createCrusherRunner(
        CONFIG,
        // Never teleport the parked wall onto a player who is standing there.
        () => Math.abs(playerRuntime.z - CONFIG.startZ) > 5,
      ),
    [CONFIG],
  );

  useEffect(() => {
    runner.reset();
    registerCrusherRunner(site.id, runner);
    previousPhase.current = runner.phase;
    previousBeat.current = -1;
    setPattern(runner.pattern);
    return () => {
      clearCrusherReading(site.id);
      clearThreat(site.id);
      unregisterCrusherRunner(site.id);
    };
  }, [runner, site.id]);

  const bricks = useMemo(() => buildBricks(CONFIG, pattern.openings), [CONFIG, pattern]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    bricks.forEach((brick, index) => {
      matrix.makeTranslation(...brick.position);
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color.set(brick.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bricks]);

  useFrame((state, rawDelta) => {
    const body = bodyRef.current;
    if (!body) return;
    // Use the same clamp as the round clock so a slow frame cannot make the
    // wall drift out of sync with the round timer.
    const delta = Math.min(rawDelta, 0.5);
    const phase = useGameStore.getState().phase;

    safeTimer.current = Math.max(0, safeTimer.current - delta);

    if (!activated.current && phase === 'playing' && playerRuntime.z <= site.triggerZ) {
      activated.current = true;
    }
    if (phase === 'playing' && activated.current) {
      runner.update(delta);
    }

    const snapshot = runner.snapshot;
    const distance = playerRuntime.z - snapshot.z;
    setCrusherReading(site.id, {
      id: site.id,
      section: site.section,
      z: snapshot.z,
      snapshot,
      distance,
      active: snapshot.phase === 'active',
    });

    // Pattern changes rebuild the hole layout and the sensor colliders.
    // Teleport (not move) the parked wall back so it never sweeps through
    // the player on the way to the next attack.
    if (snapshot.pattern !== pattern) {
      setPattern(snapshot.pattern);
      body.setTranslation({ x: 0, y: 0, z: snapshot.z }, true);
      safeTimer.current = 0.18;
    }
    body.setNextKinematicTranslation({ x: 0, y: 0, z: snapshot.z });

    // Sound cues only when this wall is close enough to matter.
    const near = distance > -12 && distance < 38;
    if (snapshot.phase !== previousPhase.current) {
      if (near) {
        if (snapshot.phase === 'warning') playSound('warning');
        if (snapshot.phase === 'active') {
          playSound('crusher');
          if (useCourseStore.getState().section === site.section) addShake(0.16);
        }
      }
      if (
        snapshot.phase === 'recovery' &&
        (previousPhase.current === 'complete' || previousPhase.current === 'recovery')
      ) {
        safeTimer.current = 0.18;
      }
      previousPhase.current = snapshot.phase;
    }
    const beat =
      snapshot.phase === 'countdown' || snapshot.phase === 'warning'
        ? snapshot.secondsLeft
        : -1;
    if (beat !== previousBeat.current) {
      if (beat > 0 && beat < 4 && near) playSound('alarm');
      previousBeat.current = beat;
    }

    // Warning lamp pulse.
    const now = state.clock.elapsedTime;
    let intensity = 0.15;
    let color = new THREE.Color('#5a1010');
    if (snapshot.phase === 'warning') {
      const blink = 0.5 + 0.5 * Math.sin(now * 12);
      intensity = 0.5 + blink * 2.2;
      color = new THREE.Color('#ff2d2d');
    } else if (snapshot.phase === 'countdown') {
      const blink = 0.5 + 0.5 * Math.sin(now * 20);
      intensity = 1 + blink * 3;
      color = new THREE.Color('#ffb02e');
    } else if (snapshot.phase === 'active') {
      intensity = 2.4;
      color = new THREE.Color('#ff3b1f');
    } else if (snapshot.phase === 'complete' || snapshot.phase === 'recovery') {
      intensity = 0.8;
      color = new THREE.Color('#63d94f');
    }
    lampsRef.current.forEach((material) => {
      if (!material) return;
      material.emissive.copy(color);
      material.emissiveIntensity = intensity;
      material.color.copy(color);
    });
    lampLights.current.forEach((light) => {
      if (!light) return;
      light.intensity = intensity * 6;
      light.color.copy(color);
    });

    // HUD threat: only while the wall is a near, real danger.
    if (distance >= -6 && distance < 32) {
      const phaseLabel: Record<string, string> = {
        warning: 'WARNING',
        countdown: 'INCOMING',
        active: snapshot.paused ? 'HOLDING' : 'SWEEPING',
        complete: 'WALL CLEAR',
        recovery: 'NEXT WAVE',
        idle: 'PREPARING',
      };
      setThreat(site.id, {
        id: site.id,
        kind: 'crusher',
        label: phaseLabel[snapshot.phase] ?? 'CRUSHER',
        detail: `${snapshot.pattern.label} · ${snapshot.pattern.openings.length} ${
          snapshot.pattern.openings.length === 1 ? 'gate' : 'gates'
        }`,
        tone:
          snapshot.phase === 'warning' || snapshot.phase === 'countdown'
            ? 'warning'
            : snapshot.phase === 'active'
              ? 'active'
              : 'calm',
        seconds: snapshot.phase === 'warning' || snapshot.phase === 'countdown'
          ? snapshot.secondsLeft
          : null,
        progress: snapshot.phase === 'active' ? snapshot.progress : null,
        distance: Math.max(0, distance),
      });
    } else {
      clearThreat(site.id);
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      type="kinematicPosition"
      colliders={false}
      position={[0, 0, CONFIG.startZ]}
      userData={{ kind: 'crusher' }}
      onIntersectionEnter={(payload) => {
        if (safeTimer.current > 0) return;
        const kind = (payload.other.rigidBody?.userData as { kind?: string } | undefined)?.kind;
        if (kind === 'player') useGameStore.getState().eliminate('crusher');
      }}
    >
      {bricks.map((brick) => (
        <CuboidCollider
          key={`c-${pattern.id}-${brick.key}`}
          args={[brick.size[0] / 2, brick.size[1] / 2, brick.size[2] / 2]}
          position={brick.position}
          sensor
        />
      ))}

      <instancedMesh
        key={pattern.id}
        ref={meshRef}
        args={[undefined, undefined, bricks.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[CONFIG.brickSize * 0.985, CONFIG.brickSize * 0.985, CONFIG.depth * 0.97]} />
        <meshStandardMaterial roughness={0.85} metalness={0.02} />
      </instancedMesh>

      {/* Glowing thresholds make every safe opening easy to read. */}
      {pattern.openings.map((opening, index) => {
        const x = (opening.col + opening.width / 2) * CONFIG.brickSize - WIDTH / 2;
        return (
          <mesh
            key={`gate-${pattern.id}-${index}`}
            position={[x, 0.09, CONFIG.depth / 2 + 0.04]}
          >
            <boxGeometry args={[opening.width * CONFIG.brickSize * 0.9, 0.16, 0.08]} />
            <meshStandardMaterial color="#63d94f" emissive="#63d94f" emissiveIntensity={1.2} />
          </mesh>
        );
      })}

      {/* Warning lights along the top of the wall. */}
      <group position={[0, HEIGHT + 0.7, 0]}>
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[WIDTH, 0.55, 0.9]} />
          <meshStandardMaterial color="#2b3245" roughness={0.7} metalness={0.25} />
        </mesh>
        {LAMP_X.map((x, index) => (
          <mesh key={x} position={[x, 0.05, -0.52]}>
            <sphereGeometry args={[0.34, 12, 10]} />
            <meshStandardMaterial
              ref={(material) => {
                if (material) lampsRef.current[index] = material;
              }}
              color="#ff2d2d"
              emissive="#ff2d2d"
              emissiveIntensity={1}
              roughness={0.3}
            />
          </mesh>
        ))}
        {LAMP_X.slice(1, 4).map((x, index) => (
          <pointLight
            key={`light-${x}`}
            ref={(light) => {
              if (light) lampLights.current[index] = light;
            }}
            position={[x, 0.4, -0.4]}
            color="#ff2d2d"
            intensity={6}
            distance={16}
          />
        ))}
      </group>

      {/* Section colour stripe: the wall belongs to its part of the course. */}
      <mesh position={[0, HEIGHT + 1.25, 0]}>
        <boxGeometry args={[WIDTH, 0.22, 0.22]} />
        <meshStandardMaterial
          color={site.accent}
          emissive={site.accent}
          emissiveIntensity={0.7}
        />
      </mesh>
    </RigidBody>
  );
}
