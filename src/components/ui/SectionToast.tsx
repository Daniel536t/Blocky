import type { CSSProperties } from 'react';
import { useCourseStore } from '../../stores/courseStore';

/** Short "SECTION CLEAR" message between sections. One at a time, 2.6 s. */
export function SectionToast() {
  const toast = useCourseStore((state) => state.toast);
  if (!toast) return null;

  return (
    <div
      key={toast.id}
      className="section-toast"
      style={{ '--toast-accent': toast.accent } as CSSProperties}
      role="status"
    >
      <p className="section-toast__title">{toast.title}</p>
      <p className="section-toast__subtitle">{toast.subtitle}</p>
    </div>
  );
}
