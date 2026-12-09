import { useEffect, useState } from 'react';
import { STAGE } from '../../config/world';
import { COURSE_SECTIONS } from '../../config/course';
import { useGameStore } from '../../stores/gameStore';
import { useCourseStore } from '../../stores/courseStore';
import { useIsTouchDevice } from '../../hooks/useIsTouchDevice';
import type { EliminationReason } from '../../types/game';

const REASONS: Record<EliminationReason, string> = {
  crusher:
    'The Crusher wall flattened you like a pancake. Look for the green gate next run.',
  fall: 'You fell off the course. Gravity always wins the argument.',
  timeout: 'The clock ran out. The finish gate was right there!',
};

function formatDuration(seconds: number) {
  return `${seconds.toFixed(1)}s`;
}

export function ResultOverlay() {
  const phase = useGameStore((state) => state.phase);
  const outcome = useGameStore((state) => state.outcome);
  const reason = useGameStore((state) => state.eliminationReason);
  const elapsed = useGameStore((state) => state.elapsed);
  const restart = useGameStore((state) => state.restart);
  const timeLeft = useGameStore((state) => state.timeLeft);
  const runId = useGameStore((state) => state.runId);
  const sectionReached = useGameStore((state) => state.sectionReached);
  const resetCourse = useCourseStore((state) => state.reset);
  const isTouch = useIsTouchDevice();
  const [spectating, setSpectating] = useState(false);

  useEffect(() => {
    setSpectating(false);
  }, [runId]);

  if (phase !== 'finished' || !outcome) return null;
  const won = outcome === 'won';
  const sectionInfo =
    COURSE_SECTIONS.find((section) => section.section === sectionReached) ?? COURSE_SECTIONS[0];

  if (!won && spectating) {
    return (
      <div className="spectate-bar">
        <span className="spectate-bar__dot" />
        <span className="spectate-bar__label">SPECTATING</span>
        <button type="button" className="btn btn--small" onClick={restart}>
          RUN AGAIN
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => setSpectating(false)}
        >
          RESULT
        </button>
      </div>
    );
  }

  return (
    <div className="result-backdrop">
      <div className={`result ${won ? 'result--won' : 'result--lost'}`}>
        <p className="result__eyebrow">
          {won ? `STAGE ${STAGE.stage} CLEAR` : 'WIPEOUT'}
        </p>
        <h2 className="result__title">{won ? 'FINISH!' : 'ELIMINATED'}</h2>
        <p className="result__reason">
          {won
            ? `All five sections beaten with ${Math.ceil(timeLeft)}s left on the clock.`
            : REASONS[reason ?? 'crusher']}
        </p>
        <p className="result__meta">
          Survived {formatDuration(elapsed)} · Reached section {sectionReached} —{' '}
          {sectionInfo.title}
        </p>
        <div className="result__actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              resetCourse();
              restart();
            }}
          >
            RUN AGAIN
          </button>
          {!won && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setSpectating(true)}
            >
              SPECTATE
            </button>
          )}
        </div>
        {!isTouch && <p className="result__hint">or press R</p>}
      </div>
    </div>
  );
}
