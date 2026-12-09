import { create } from 'zustand';
import { COURSE_SECTIONS, courseProgress } from '../config/course';

export interface SectionToast {
  id: number;
  title: string;
  subtitle: string;
  accent: string;
}

interface CourseState {
  /** 1-based current section. */
  section: number;
  totalSections: number;
  title: string;
  subtitle: string;
  hazard: string;
  accent: string;
  /** 0..1 along the whole course. */
  progress: number;
  toast: SectionToast | null;

  setSection: (section: number) => void;
  setProgress: (value: number) => void;
  clearToast: (id: number) => void;
  reset: () => void;
}

const first = COURSE_SECTIONS[0];
let toastId = 0;

const initial = {
  section: first.section,
  totalSections: COURSE_SECTIONS.length,
  title: first.title,
  subtitle: first.subtitle,
  hazard: first.hazard,
  accent: first.accent,
  progress: 0,
  toast: null as SectionToast | null,
};

function sectionDefinition(section: number) {
  return COURSE_SECTIONS.find((item) => item.section === section) ?? first;
}

export const useCourseStore = create<CourseState>((set, get) => ({
  ...initial,

  setSection: (section) => {
    const state = get();
    if (state.section === section) return;
    const definition = sectionDefinition(section);
    const advancing = section > state.section;
    const previous = sectionDefinition(state.section);
    toastId += 1;
    set({
      section: definition.section,
      title: definition.title,
      subtitle: definition.subtitle,
      hazard: definition.hazard,
      accent: definition.accent,
      toast: advancing
        ? {
            id: toastId,
            title: `SECTION ${previous.section} CLEAR`,
            subtitle: `${previous.hazard} beaten — next: ${definition.title}`,
            accent: previous.accent,
          }
        : state.toast,
    });
  },

  setProgress: (value) => {
    const next = Math.round(Math.max(0, Math.min(1, value)) * 400) / 400;
    if (get().progress !== next) set({ progress: next });
  },

  clearToast: (id) => {
    if (get().toast?.id === id) set({ toast: null });
  },

  reset: () => set({ ...initial, progress: 0, toast: null }),
}));

/** Section definition for a world Z, without pulling in React. */
export function sectionProgressAt(z: number) {
  return { progress: courseProgress(z), section: undefined };
}
