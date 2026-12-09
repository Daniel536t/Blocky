import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { courseProgress, sectionAtZ } from '../../config/course';
import { useGameStore } from '../../stores/gameStore';
import { useCourseStore } from '../../stores/courseStore';
import { useThreatStore } from '../../stores/threatStore';
import { playerRuntime } from '../../systems/playerRuntime';
import { resetPlayerHit } from '../../systems/playerHit';
import { resetShake } from '../../systems/shake';
import { resetCrusherReadings } from '../../systems/obstacles/crusherRegistry';
import { resetThreats } from '../../systems/obstacles/threatRegistry';

/**
 * One small system that turns the player's position into course state:
 * current section, progress, completion toast, and the HUD hazard feed.
 */
export function CourseDirector() {
  const runId = useGameStore((state) => state.runId);
  const toast = useCourseStore((state) => state.toast);
  const toastId = toast?.id ?? -1;

  useFrame(() => {
    const store = useGameStore.getState();
    if (store.phase === 'playing' || store.phase === 'obstacle_resolution') {
      const z = playerRuntime.z;
      const section = sectionAtZ(z);
      const course = useCourseStore.getState();
      course.setSection(section.section);
      course.setProgress(courseProgress(z));
      store.reachSection(section.section);
    }
    useThreatStore.getState().sync();
  });

  // A section toast is a short, single message: never stacked.
  useEffect(() => {
    if (toastId < 0) return;
    const timer = window.setTimeout(() => {
      useCourseStore.getState().clearToast(toastId);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [toastId]);

  useEffect(() => {
    useCourseStore.getState().reset();
    useThreatStore.getState().reset();
    resetCrusherReadings();
    resetThreats();
    resetPlayerHit();
    resetShake();
  }, [runId]);

  return null;
}
