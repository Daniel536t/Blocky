import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CapsuleCollider,
  CuboidCollider,
  RigidBody,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import { PLAYER } from '../../config/player';
import { WORLD } from '../../config/world';
import { useGameStore } from '../../stores/gameStore';
import { readMoveVector, useInputStore } from '../../stores/inputStore';
import {
  recordHeight,
  recordJump,
  registerBodyProbe,
  registerTeleport,
} from '../../systems/debug';
import { playSound } from '../../systems/audio';
import { playerHit } from '../../systems/playerHit';
import { playerRuntime } from '../../systems/playerRuntime';
import { PlayerModel, type PlayerMotion } from './PlayerModel';

function shortestAngle(from: number, to: number) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function Player() {
  const bodyRef = useRef<RapierRigidBody>(null);
  const modelRef = useRef<THREE.Group>(null);
  const grounded = useRef(false);
  const wasGrounded = useRef(true);
  const coyote = useRef(0);
  const jumpBuffer = useRef(0);
  const jumpAge = useRef(0);
  const yaw = useRef(0);
  const eliminatedFor = useRef(0);
  const settled = useRef(false);

  const motion = useMemo<PlayerMotion>(
    () => ({
      speed: 0,
      grounded: true,
      verticalSpeed: 0,
      landTimer: 1,
      airTime: 0,
      stunned: false,
    }),
    [],
  );
  const motionRef = useRef<PlayerMotion>(motion);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    registerTeleport((x, y, z) => {
      const body = bodyRef.current;
      if (!body) return;
      body.setTranslation({ x, y, z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    });
    registerBodyProbe(() => {
      const body = bodyRef.current;
      if (!body) return null;
      const t = body.translation();
      return { x: t.x, y: t.y, z: t.z, vy: body.linvel().y, type: body.bodyType() };
    });
  }, []);

  useFrame((_, rawDelta) => {
    const body = bodyRef.current;
    if (!body) return;
    const delta = Math.min(rawDelta, 1 / 30);
    const store = useGameStore.getState();
    const input = useInputStore.getState();
    playerHit.stun = Math.max(0, playerHit.stun - delta);
    playerHit.invuln = Math.max(0, playerHit.invuln - delta);
    const canControl = store.phase === 'playing' && store.alive && playerHit.stun <= 0;

    const velocity = body.linvel();
    const position = body.translation();

    // A hammer hit queues one impulse. It launches the player and takes away
    // steering for a moment, then control comes back. Never a hidden death.
    if (playerHit.pending) {
      body.setLinvel(
        { x: playerHit.vx, y: Math.max(velocity.y, 5.2), z: playerHit.vz },
        true,
      );
      playerHit.pending = false;
    }

    wasGrounded.current = grounded.current;
    coyote.current = grounded.current
      ? PLAYER.coyoteTime
      : Math.max(0, coyote.current - delta);
    jumpBuffer.current = Math.max(0, jumpBuffer.current - delta);
    jumpAge.current += delta;

    if (canControl) {
      if (input.consumeJump()) jumpBuffer.current = PLAYER.jumpBufferTime;

      const move = readMoveVector();
      const targetX = move.x * PLAYER.moveSpeed;
      const targetZ = move.z * PLAYER.moveSpeed;
      const wantsToMove = Math.hypot(move.x, move.z) > 0.1;
      const rate = (wantsToMove ? PLAYER.acceleration : PLAYER.deceleration) *
        (grounded.current ? 1 : PLAYER.airControl);
      const blend = 1 - Math.exp(-rate * delta);

      let nextY = velocity.y;
      if (jumpBuffer.current > 0 && coyote.current > 0) {
        nextY = PLAYER.jumpSpeed;
        if (import.meta.env.DEV) recordJump();
        jumpBuffer.current = 0;
        jumpAge.current = 0;
        coyote.current = 0;
        grounded.current = false;
        motion.grounded = false;
        playSound('jump');
      }

      body.setLinvel(
        {
          x: velocity.x + (targetX - velocity.x) * blend,
          y: nextY,
          z: velocity.z + (targetZ - velocity.z) * blend,
        },
        true,
      );

      // Short hop when the jump control is released early.
      const cuttingJump =
        !grounded.current && velocity.y > 0.5 && !input.jumpHeld && jumpAge.current > 0.12;
      body.setGravityScale(cuttingJump ? PLAYER.fallMultiplier : 1, true);

      if (wantsToMove) {
        const targetYaw = Math.atan2(-move.x, -move.z);
        yaw.current +=
          shortestAngle(yaw.current, targetYaw) * Math.min(1, delta * PLAYER.turnSpeed);
      }
    } else if (playerHit.stun > 0) {
      // Keep the knockback momentum: no steering, no braking.
      body.setGravityScale(1, true);
    } else {
      const blend = 1 - Math.exp(-PLAYER.deceleration * delta);
      body.setLinvel(
        {
          x: velocity.x + (0 - velocity.x) * blend,
          y: velocity.y,
          z: velocity.z + (0 - velocity.z) * blend,
        },
        true,
      );
      body.setGravityScale(1, true);
    }

    const horizontalSpeed = Math.hypot(body.linvel().x, body.linvel().z);
    const verticalSpeed = body.linvel().y;

    // Landing detection uses the feet sensor, so it works on every surface.
    if (!wasGrounded.current && grounded.current && store.phase === 'playing') {
      motion.landTimer = 0;
      if (verticalSpeed < -2) playSound('land');
    }

    motion.speed = horizontalSpeed;
    motion.stunned = playerHit.stun > 0;
    motion.grounded = grounded.current;
    motion.verticalSpeed = verticalSpeed;
    motion.landTimer += delta;
    motion.airTime = grounded.current ? 0 : motion.airTime + delta;

    if (modelRef.current) {
      modelRef.current.rotation.y = yaw.current;
      if (store.outcome === 'lost') {
        eliminatedFor.current += delta;
        const t = Math.min(1, eliminatedFor.current / 0.85);
        modelRef.current.rotation.x = t * 1.35;
        modelRef.current.rotation.z = t * 0.5;
        modelRef.current.position.y =
          -PLAYER.centerOffset + Math.sin(Math.min(1, t) * Math.PI) * 0.3;
      } else {
        eliminatedFor.current = 0;
        modelRef.current.rotation.x = 0;
        modelRef.current.rotation.z = 0;
      }
    }

    playerRuntime.x = position.x;
    playerRuntime.y = position.y;
    playerRuntime.z = position.z;
    playerRuntime.yaw = yaw.current;
    playerRuntime.speed = horizontalSpeed;
    playerRuntime.verticalSpeed = verticalSpeed;
    playerRuntime.grounded = grounded.current;
    playerRuntime.stunned = playerHit.stun > 0;
    playerRuntime.status = store.alive
      ? 'alive'
      : store.outcome === 'won'
        ? 'finished'
        : 'eliminated';
    if (import.meta.env.DEV) recordHeight(position.y);

    if (store.phase === 'playing' && position.y < WORLD.killY) {
      store.eliminate('fall');
      body.setLinvel({ x: 0, y: velocity.y, z: 0 }, true);
    }

    // After a fall, stop the body just under the course so the spectator
    // camera keeps a visible character instead of an empty pit.
    if (!store.alive && !settled.current && position.y < WORLD.killY - 3) {
      settled.current = true;
      body.setTranslation({ x: position.x, y: WORLD.killY - 3, z: position.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setGravityScale(0, true);
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      position={[WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z]}
      lockRotations
      canSleep={false}
      ccd
      linearDamping={0.05}
      userData={{ kind: 'player' }}
      onIntersectionEnter={() => {
        grounded.current = true;
        coyote.current = PLAYER.coyoteTime;
      }}
      onIntersectionExit={() => {
        grounded.current = false;
      }}
    >
      <CapsuleCollider args={[PLAYER.capsuleHalfHeight, PLAYER.capsuleRadius]} friction={0.2} />
      {/* Feet sensor: real Rapier overlap test for ground detection. */}
      <CuboidCollider args={[0.3, 0.16, 0.3]} position={[0, -0.88, 0]} sensor />

      <group
        ref={modelRef}
        position={[0, -PLAYER.centerOffset, 0]}
        scale={PLAYER.modelScale}
      >
        <PlayerModel motion={motionRef} />
      </group>
    </RigidBody>
  );
}
