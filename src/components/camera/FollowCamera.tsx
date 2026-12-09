import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { CAMERA } from '../../config/player';
import { useGameStore } from '../../stores/gameStore';
import { playerRuntime } from '../../systems/playerRuntime';
import { registerCameraProbe } from '../../systems/debug';
import { decayShake, shakeState } from '../../systems/shake';

/**
 * Third-person chase camera with smoothed follow, vertical damping and a
 * Rapier ray test so it never sits inside the crusher wall or the ground.
 * When the local player is eliminated it becomes a slow spectator camera.
 */
export function FollowCamera() {
  const { camera, size } = useThree();
  const { world, rapier } = useRapier();
  const lookAt = useRef(new THREE.Vector3(0, 1.4, 0));
  const desired = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  const pivot = useRef(new THREE.Vector3());
  const forward = useRef(new THREE.Vector3());
  const ray = useMemo(
    () => new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }),
    [rapier],
  );
  const orbit = useRef(Math.PI);
  const initialized = useRef(false);
  const runId = useGameStore((state) => state.runId);
  const lastRun = useRef(runId);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    registerCameraProbe(() => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z }));
  }, [camera]);

  // Portrait phones need a wider lens, otherwise the gaps on either side of
  // the crusher fall outside the view.
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const target = size.width / Math.max(1, size.height) < 0.9 ? 70 : 55;
    if (camera.fov !== target) {
      camera.fov = target;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  const spectating = useGameStore(
    (state) =>
      (state.phase === 'obstacle_resolution' || state.phase === 'finished') &&
      state.outcome === 'lost',
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 30);
    decayShake(delta);

    // A new run starts from the spawn: snap instead of swooping in.
    if (runId !== lastRun.current) {
      lastRun.current = runId;
      initialized.current = false;
      orbit.current = Math.PI;
    }

    if (spectating) {
      // Orbit the last known player position. With more players this focus
      // will follow the surviving group instead.
      const focus = target.current.set(
        playerRuntime.x,
        Math.max(playerRuntime.y, 0.5),
        playerRuntime.z,
      );
      orbit.current += delta * CAMERA.spectator.orbitSpeed;
      desired.current.set(
        focus.x + Math.sin(orbit.current) * CAMERA.spectator.radius,
        focus.y + CAMERA.spectator.height,
        focus.z + Math.cos(orbit.current) * CAMERA.spectator.radius,
      );
      const blend = 1 - Math.exp(-CAMERA.spectator.blendSharpness * delta);
      camera.position.lerp(desired.current, blend);
      lookAt.current.lerp(
        focus.clone().setY(focus.y + CAMERA.spectator.lookHeight),
        1 - Math.exp(-5 * delta),
      );
      camera.lookAt(lookAt.current);
      return;
    }

    target.current.set(playerRuntime.x, playerRuntime.y, playerRuntime.z);
    desired.current.set(
      target.current.x + CAMERA.offset.x,
      target.current.y + CAMERA.offset.y,
      target.current.z + CAMERA.offset.z,
    );

    // Camera collision: cast from the player's chest towards the ideal spot.
    // Use the real player position, not the smoothed look target, so the test
    // stays correct on fast movement.
    pivot.current.set(
      target.current.x,
      target.current.y + CAMERA.lookAtHeight,
      target.current.z,
    );
    forward.current.copy(desired.current).sub(pivot.current);
    const distance = forward.current.length();
    forward.current.normalize();
    ray.origin.x = pivot.current.x;
    ray.origin.y = pivot.current.y;
    ray.origin.z = pivot.current.z;
    ray.dir.x = forward.current.x;
    ray.dir.y = forward.current.y;
    ray.dir.z = forward.current.z;
    const hit = world.castRay(
      ray,
      distance,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      (collider) => {
        const body = collider.parent();
        const kind = (body?.userData as { kind?: string } | undefined)?.kind;
        return kind !== 'player' && kind !== 'trigger';
      },
    );
    if (hit) {
      // Pull the camera to just in front of the blocking collider.
      const safe = Math.min(
        distance,
        Math.max(0.8, hit.timeOfImpact - CAMERA.collisionPadding),
      );
      desired.current.copy(pivot.current).addScaledVector(forward.current, safe);
    }
    desired.current.y = Math.max(desired.current.y, 1.6);

    const lookTarget = target.current.clone().setY(target.current.y + CAMERA.lookAtHeight);
    if (!initialized.current) {
      camera.position.copy(desired.current);
      lookAt.current.copy(lookTarget);
      camera.lookAt(lookAt.current);
      initialized.current = true;
      return;
    }

    const follow = 1 - Math.exp(-CAMERA.followSharpness * delta);
    const vertical = 1 - Math.exp(-CAMERA.verticalSharpness * delta);
    const previousY = camera.position.y;
    camera.position.lerp(desired.current, follow);
    camera.position.y = previousY + (camera.position.y - previousY) * vertical;

    // Final guard: the smoothed position must not end up behind a wall either.
    forward.current.copy(camera.position).sub(pivot.current);
    const currentDistance = forward.current.length();
    if (currentDistance > 0.01) {
      forward.current.normalize();
      ray.origin.x = pivot.current.x;
      ray.origin.y = pivot.current.y;
      ray.origin.z = pivot.current.z;
      ray.dir.x = forward.current.x;
      ray.dir.y = forward.current.y;
      ray.dir.z = forward.current.z;
      const guardHit = world.castRay(
        ray,
        currentDistance,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        (collider) => {
          const body = collider.parent();
          const kind = (body?.userData as { kind?: string } | undefined)?.kind;
          return kind !== 'player' && kind !== 'trigger';
        },
      );
      if (guardHit) {
        const safe = Math.max(0.8, guardHit.timeOfImpact - CAMERA.collisionPadding);
        camera.position.copy(pivot.current).addScaledVector(forward.current, safe);
      }
    }

    lookAt.current.lerp(lookTarget, 1 - Math.exp(-CAMERA.lookSharpness * delta));
    camera.lookAt(lookAt.current);

    // Short impact shake. Applied after the look so it never fights the aim.
    if (shakeState.amount > 0.001) {
      const power = shakeState.amount * 0.32;
      const t = performance.now() / 1000;
      camera.position.x += Math.sin(t * 47) * power;
      camera.position.y += Math.cos(t * 39) * power * 0.7;
      camera.position.z += Math.sin(t * 53 + 1.7) * power * 0.5;
    }
  });

  return null;
}
