import { useMemo } from 'react';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 horizonColor;
  varying vec3 vWorldPosition;
  void main() {
    float height = normalize(vWorldPosition).y;
    float t = clamp(pow(max(height, 0.0), 0.6), 0.0, 1.0);
    gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
  }
`;

/** Cheap cartoon sky dome: no textures, one draw call. */
export function SkyGradient({
  top = '#1f74cc',
  horizon = '#a5dcff',
}: {
  top?: string;
  horizon?: string;
}) {
  const uniforms = useMemo(
    () => ({
      topColor: { value: new THREE.Color(top) },
      horizonColor: { value: new THREE.Color(horizon) },
    }),
    [top, horizon],
  );

  return (
    <mesh scale={[1, 1, 1]} frustumCulled={false}>
      <sphereGeometry args={[380, 32, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}
