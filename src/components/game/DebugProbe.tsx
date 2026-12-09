import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

interface Stats {
  fps: number;
  calls: number;
  triangles: number;
}

/** Development-only render stats, read by the browser tests. */
export function DebugProbe() {
  const gl = useThree((state) => state.gl);
  const frames = useRef(0);
  const since = useRef(performance.now());

  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    const elapsed = now - since.current;
    if (elapsed < 1000) return;
    const stats: Stats = {
      fps: Math.round((frames.current * 1000) / elapsed),
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
    };
    (window as unknown as { __BLOCK_RUN_STATS__?: Stats }).__BLOCK_RUN_STATS__ = stats;
    frames.current = 0;
    since.current = now;
  });

  return null;
}
