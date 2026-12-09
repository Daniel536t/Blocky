import type { CSSProperties } from 'react';
import { useIsTouchDevice } from '../../hooks/useIsTouchDevice';
import { useGameStore } from '../../stores/gameStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useCourseStore } from '../../stores/courseStore';
import { STAGE } from '../../config/world';
import { COURSE_SECTIONS } from '../../config/course';
import { ClockIcon, FlagIcon, PeopleIcon, SoundOffIcon, SoundOnIcon } from './Icons';
import { Joystick } from './Joystick';
import { JumpButton } from './JumpButton';
import { CountdownOverlay } from './CountdownOverlay';
import { ResultOverlay } from './ResultOverlay';
import { ObstacleBanner } from './ObstacleBanner';
import { DangerOverlay } from './DangerOverlay';
import { SectionToast } from './SectionToast';

function formatTime(seconds: number) {
  const total = Math.max(0, Math.ceil(seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function Hud() {
  const phase = useGameStore((state) => state.phase);
  // Subscribe to whole seconds only: the clock updates every frame.
  const secondsLeft = useGameStore((state) => Math.ceil(state.timeLeft));
  const outcome = useGameStore((state) => state.outcome);
  const muted = useSettingsStore((state) => state.muted);
  const toggleMuted = useSettingsStore((state) => state.toggleMuted);
  const section = useCourseStore((state) => state.section);
  const totalSections = useCourseStore((state) => state.totalSections);
  const sectionTitle = useCourseStore((state) => state.title);
  const sectionSubtitle = useCourseStore((state) => state.subtitle);
  const accent = useCourseStore((state) => state.accent);
  const progress = useCourseStore((state) => state.progress);
  const isTouch = useIsTouchDevice();

  const resolved = phase === 'obstacle_resolution' || phase === 'finished';
  const status = resolved
    ? outcome === 'won'
      ? 'FINISHED'
      : 'ELIMINATED'
    : phase === 'playing'
      ? 'ALIVE'
      : 'READY';
  const statusClass = resolved
    ? outcome === 'won'
      ? 'status--won'
      : 'status--lost'
    : 'status--alive';
  const finishLabel = outcome === 'won' ? 'Finish reached!' : 'Reach the Finish!';

  return (
    <div className="hud" style={{ '--section-accent': accent } as CSSProperties}>
      <DangerOverlay />

      <header className="hud__top">
        <div className="hud__left">
          <h1 className="logo">
            BLOCK<span>RUN</span>
          </h1>
          <div className="card card--players">
            <PeopleIcon />
            <div>
              <div className="card__value">1 / 1</div>
              <div className="card__label">Solo</div>
            </div>
          </div>
          <div className={`status ${statusClass}`}>
            <span className="status__dot" />
            <span>{status}</span>
            <span className="status__name">You</span>
          </div>
        </div>

        <div className="hud__center">
          <div className="card card--stage">
            <span className="stage__eyebrow">
              Stage {STAGE.stage} / {STAGE.totalStages}
            </span>
            <span className="stage__title">
              <span className="stage__section">
                {section}/{totalSections}
              </span>
              {sectionTitle}
            </span>
            <div className="section-dots" aria-hidden="true">
              {COURSE_SECTIONS.map((item) => (
                <span
                  key={item.id}
                  className={
                    item.section < section
                      ? 'section-dot section-dot--done'
                      : item.section === section
                        ? 'section-dot section-dot--current'
                        : 'section-dot'
                  }
                />
              ))}
            </div>
            <span className="stage__sub">{sectionSubtitle}</span>
            <div className="section-progress" aria-hidden="true">
              <span style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
          <div className={`timer ${secondsLeft <= 15 ? 'timer--low' : ''}`}>
            <ClockIcon />
            <span>{formatTime(secondsLeft)}</span>
          </div>
        </div>

        <div className="hud__right">
          <div className={`card card--finish ${outcome === 'won' ? 'card--finish-done' : ''}`}>
            <FlagIcon />
            <span>{finishLabel}</span>
          </div>
          <button
            type="button"
            className="sound-toggle"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            onClick={toggleMuted}
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>
        </div>
      </header>

      <div className="hud__bottom">
        <Joystick />
        <JumpButton />
      </div>

      <ObstacleBanner />
      <SectionToast />

      {!isTouch && (
        <div className="hint">
          <span>WASD / Arrows</span> move · <span>Space</span> jump · <span>R</span> restart
        </div>
      )}

      <CountdownOverlay />
      <ResultOverlay />
    </div>
  );
}
