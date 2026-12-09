import { useGameStore } from '../../stores/gameStore';
import { useThreatStore } from '../../stores/threatStore';

const KIND_LABEL = {
  crusher: 'CRUSHER',
  hammer: 'HAMMERS',
  floor: 'FLOOR',
} as const;

/**
 * One strip for whatever hazard is nearest: the crusher sequence, a hammer
 * line, or shaking floor tiles. Fed by the threat store, so it only re-renders
 * when a visible value changes.
 */
export function ObstacleBanner() {
  const gamePhase = useGameStore((state) => state.phase);
  const visible = useThreatStore((state) => state.visible);
  const kind = useThreatStore((state) => state.kind);
  const label = useThreatStore((state) => state.label);
  const detail = useThreatStore((state) => state.detail);
  const tone = useThreatStore((state) => state.tone);
  const seconds = useThreatStore((state) => state.seconds);
  const progress = useThreatStore((state) => state.progress);

  if (gamePhase === 'waiting' || gamePhase === 'finished' || !visible) return null;

  return (
    <div className={`crusher-banner crusher-banner--${tone}`}>
      <div className="crusher-banner__head">
        <span className="crusher-banner__dot" />
        <span className="crusher-banner__title">
          {KIND_LABEL[kind]} · {label}
          {seconds !== null ? ` · ${Math.max(1, seconds)}` : ''}
        </span>
      </div>
      <div className="crusher-banner__body">
        <span className="crusher-banner__pattern">{detail}</span>
      </div>
      {progress !== null && (
        <div className="crusher-banner__bar">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
}
