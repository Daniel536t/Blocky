import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierCollider } from '@react-three/rapier';
import * as THREE from 'three';
import type { FloorZoneSpec } from '../../config/obstacles';
import { floorTile, floorTileDrop, floorTileState } from '../../config/obstacles';
import { COURSE } from '../../config/course';
import { useGameStore } from '../../stores/gameStore';
import { playSound } from '../../systems/audio';
import { addShake } from '../../systems/shake';
import { playerRuntime } from '../../systems/playerRuntime';
import { FloorClock, floorRegistry } from '../../systems/obstacles/floorRunner';
import { useEffect } from 'react';
import { clearThreat, setThreat } from '../../systems/obstacles/threatRegistry';

const SOLID_COLORS = ['#58cd49', '#50c23f'];
const WARNING_COLOR = new THREE.Color('#ffb24a');
const GONE_COLOR = new THREE.Color('#1b2a33');

/**
 * A grid of floor tiles that shake, drop, and come back. Each tile has a real
 * collider that is switched off while the tile is gone, so a player standing
 * on it actually falls. Tiles are drawn in one instanced mesh.
 */
export function CollapsingFloor({ zone }: { zone: FloorZoneSpec }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const colliders = useRef<(RapierCollider | null)[]>([]);
  const enabledState = useRef<boolean[]>([]);
  const clock = useRef(new FloorClock());
  const warned = useRef<boolean[]>([]);
  const tiles = useMemo(() => {
    const list: { row: number; col: number; x: number; z: number; width: number; depth: number }[] = [];
    for (let row = 0; row < zone.rows; row += 1) {
      for (let col = 0; col < zone.cols; col += 1) {
        const geometry = floorTile(zone, row, col, COURSE.platform.width);
        list.push({ row, col, ...geometry });
      }
    }
    return list;
  }, [zone]);

  const count = tiles.length;

  useLayoutEffect(() => {
    enabledState.current = new Array(count).fill(true);
    colliders.current = new Array(count).fill(null);
    warned.current = new Array(count).fill(false);
  }, [count]);

  useEffect(() => {
    floorRegistry.set(zone.id, { zone, clock: clock.current });
    return () => {
      floorRegistry.delete(zone.id);
    };
  }, [zone]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.5);
    const playing = useGameStore.getState().phase === 'playing';
    const active = clock.current.update(
      playing ? delta : 0,
      playerRuntime.z,
      zone.triggerZ,
    );
    const mesh = meshRef.current;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    const color = new THREE.Color();
    let nearestWarning = Number.POSITIVE_INFINITY;

    tiles.forEach((tile, index) => {
      const state = active
        ? floorTileState(zone, tile.row, clock.current.time)
        : { phase: 'solid' as const, progress: 1, open: false };
      // Only the authored columns drop. The rest of the row is safe ground.
      const collapses = (zone.collapseColumns[tile.row] ?? []).includes(tile.col);
      const open = state.open && collapses;
      const drop = collapses ? floorTileDrop(state) : 0;
      const shake =
        state.phase === 'warning' && collapses
          ? Math.sin(clock.current.time * 46 + index) * 0.07
          : 0;

      // Real collision follows the logical state.
      const shouldEnable = !open;
      if (colliders.current[index] && enabledState.current[index] !== shouldEnable) {
        colliders.current[index]?.setEnabled(shouldEnable);
        enabledState.current[index] = shouldEnable;
      }

      if (mesh) {
        position.set(tile.x + shake, 0.02 - drop, tile.z);
        scale.set(tile.width - 0.08, 0.55, tile.depth - 0.08);
        matrix.compose(position, quaternion, scale);
        mesh.setMatrixAt(index, matrix);

        if (state.phase === 'warning' && collapses) {
          const k = 0.35 + 0.65 * Math.abs(Math.sin(clock.current.time * 20));
          color.copy(WARNING_COLOR).multiplyScalar(k);
        } else if (open) {
          color.copy(GONE_COLOR);
        } else {
          color.set(SOLID_COLORS[(tile.row + tile.col) % 2]);
        }
        mesh.setColorAt(index, color);
      }

      if (state.phase === 'warning' && collapses && tile.z < playerRuntime.z + 2) {
        nearestWarning = Math.min(nearestWarning, Math.abs(playerRuntime.z - tile.z));
      }

      // Collapse sound and shake at the moment a tile goes.
      if (collapses && state.phase === 'falling' && state.progress < 0.12 && !warned.current[index]) {
        warned.current[index] = true;
        if (Math.abs(tile.z - playerRuntime.z) < 12) {
          playSound('collapse');
          addShake(0.12);
        }
      }
      if (!collapses || state.phase === 'solid') warned.current[index] = false;
    });

    if (mesh) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // HUD feed
    const ahead = playerRuntime.z - zone.startZ;
    if (ahead > -6 && ahead < 24) {
      const warning = nearestWarning < 8;
      setThreat(zone.id, {
        id: zone.id,
        kind: 'floor',
        label: warning ? 'TILES SHAKING' : 'COLLAPSING FLOOR',
        detail: warning ? 'Move off the orange tile!' : 'Pick a safe lane and keep moving',
        tone: warning ? 'active' : 'warning',
        seconds: null,
        progress: null,
        distance: Math.max(0, ahead),
      });
    } else {
      clearThreat(zone.id);
    }
  });

  return (
    <group>
      <RigidBody type="fixed" colliders={false} userData={{ kind: 'ground' }}>
        {tiles.map((tile, index) => (
          <CuboidCollider
            key={`${tile.row}-${tile.col}`}
            ref={(collider) => {
              colliders.current[index] = collider;
            }}
            args={[tile.width / 2 - 0.04, 0.275, tile.depth / 2 - 0.04]}
            position={[tile.x, -0.255, tile.z]}
            friction={0.6}
          />
        ))}
      </RigidBody>

      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>

      {/* Pit below the tiles: makes a fall read as a fall. */}
      <mesh position={[0, -7.5, (zone.startZ + zone.endZ) / 2]} receiveShadow>
        <boxGeometry args={[COURSE.platform.width - 1, 0.4, zone.startZ - zone.endZ]} />
        <meshStandardMaterial color="#17222e" roughness={1} />
      </mesh>
      <pointLight
        position={[0, -3, (zone.startZ + zone.endZ) / 2]}
        color="#ff6a4a"
        intensity={8}
        distance={30}
      />

      {/* Hazard edge stripes */}
      {[zone.startZ, zone.endZ].map((z) => (
        <mesh key={z} position={[0, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[COURSE.platform.width, 0.7]} />
          <meshBasicMaterial color={zone.accent} transparent opacity={0.65} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
