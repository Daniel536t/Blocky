import { useLayoutEffect, useMemo, useRef } from 'react';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { ACTIVE_STAGE } from '../../config/stages';
import { COURSE, groundSlabs, type GroundSlab } from '../../config/course';
import { createRandom } from '../../systems/random';

const { width, thickness } = COURSE.platform;
const TILE = 2;
const ENV = ACTIVE_STAGE.environment;
const TILE_COLORS = [ENV.grassLight, ENV.grassDark];

/** Checkered voxel turf for one solid slab. One instanced draw call each. */
function GrassTiles({ slab }: { slab: GroundSlab }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cols = Math.floor(width / TILE);
  const rows = Math.floor(slab.depth / TILE);
  const count = cols * rows;

  const tiles = useMemo(() => {
    const random = createRandom(1337 + Math.round(slab.startZ));
    return Array.from({ length: count }, (_, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      return {
        x: -width / 2 + TILE / 2 + col * TILE,
        z: slab.startZ - TILE / 2 - row * TILE,
        color: TILE_COLORS[(col + row) % 2],
        lift: random() * 0.01,
      };
    });
  }, [cols, count, slab.startZ]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    tiles.forEach((tile, index) => {
      matrix.compose(
        new THREE.Vector3(tile.x, 0.02 + tile.lift, tile.z),
        new THREE.Quaternion(),
        new THREE.Vector3(TILE, 0.04, TILE),
      );
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color.set(tile.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tiles]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.95} />
    </instancedMesh>
  );
}

function Slab({ slab }: { slab: GroundSlab }) {
  return (
    <group>
      <RigidBody type="fixed" colliders={false} userData={{ kind: 'ground' }}>
        <CuboidCollider
          args={[width / 2, thickness / 2, slab.depth / 2]}
          position={[0, -thickness / 2, slab.centerZ]}
        />
      </RigidBody>

      <mesh position={[0, -0.6, slab.centerZ]} receiveShadow>
        <boxGeometry args={[width, 1.2, slab.depth]} />
        <meshStandardMaterial color={ENV.grassBase} roughness={0.95} />
      </mesh>
      <GrassTiles slab={slab} />

      <mesh position={[0, -2.6, slab.centerZ]} receiveShadow castShadow>
        <boxGeometry args={[width - 1.5, 3, Math.max(0.4, slab.depth - 1.5)]} />
        <meshStandardMaterial color={ENV.dirt} roughness={1} />
      </mesh>
      <mesh position={[0, -5.2, slab.centerZ]} castShadow receiveShadow>
        <boxGeometry args={[width - 6, 2.4, Math.max(0.4, slab.depth - 6)]} />
        <meshStandardMaterial color={ENV.stone} roughness={1} />
      </mesh>
    </group>
  );
}

/**
 * Solid ground, split around the collapsing floor zones. The zones are real
 * holes: no hidden collider under them, so a failed jump is an honest fall.
 */
export function GrassPlatform() {
  const slabs = useMemo(() => groundSlabs(), []);
  return (
    <group>
      {slabs.map((slab) => (
        <Slab key={`${slab.startZ}-${slab.endZ}`} slab={slab} />
      ))}
    </group>
  );
}
