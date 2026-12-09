import { useCallback, useRef } from 'react';
import { useInputStore } from '../../stores/inputStore';

/** Touch + mouse virtual joystick. Writes to the non-reactive input store. */
export function Joystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);
  const setAnalog = useInputStore((state) => state.setAnalog);
  const clearAnalog = useInputStore((state) => state.clearAnalog);

  const update = useCallback(
    (clientX: number, clientY: number) => {
      const base = baseRef.current;
      if (!base) return;
      const rect = base.getBoundingClientRect();
      const radius = rect.width / 2 - 10;
      let dx = clientX - (rect.left + rect.width / 2);
      let dy = clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy);
      if (length > radius) {
        dx = (dx / length) * radius;
        dy = (dy / length) * radius;
      }
      if (knobRef.current) {
        knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      }
      const nx = dx / radius;
      const ny = dy / radius;
      if (Math.hypot(nx, ny) < 0.12) {
        setAnalog(0, 0);
      } else {
        // Screen Y is down; the input store uses up = forward.
        setAnalog(nx, -ny);
      }
    },
    [setAnalog],
  );

  const release = useCallback(() => {
    activeId.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    clearAnalog();
  }, [clearAnalog]);

  return (
    <div
      ref={baseRef}
      className="joystick"
      role="group"
      aria-label="Move joystick"
      onPointerDown={(event) => {
        event.preventDefault();
        activeId.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture can fail for synthetic pointers; dragging still works.
        }
        update(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (activeId.current !== event.pointerId) return;
        update(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        if (activeId.current === event.pointerId) release();
      }}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <div className="joystick__arrows" aria-hidden="true">
        <span className="joystick__arrow joystick__arrow--up" />
        <span className="joystick__arrow joystick__arrow--down" />
        <span className="joystick__arrow joystick__arrow--left" />
        <span className="joystick__arrow joystick__arrow--right" />
      </div>
      <div ref={knobRef} className="joystick__knob" />
    </div>
  );
}
