import { create } from 'zustand';
import { nearestThreat, type Threat, type ThreatKind, type ThreatTone } from '../systems/obstacles/threatRegistry';

interface ThreatUiState {
  visible: boolean;
  kind: ThreatKind;
  label: string;
  detail: string;
  tone: ThreatTone;
  seconds: number | null;
  progress: number | null;
  /** Called every frame; stores only visible changes. */
  sync: () => void;
  reset: () => void;
}

const initial = {
  visible: false,
  kind: 'crusher' as ThreatKind,
  label: '',
  detail: '',
  tone: 'calm' as ThreatTone,
  seconds: null as number | null,
  progress: null as number | null,
};

export const useThreatStore = create<ThreatUiState>((set, get) => ({
  ...initial,

  sync: () => {
    const threat = nearestThreat();
    const state = get();
    if (!threat) {
      if (state.visible) set({ visible: false });
      return;
    }
    const seconds = threat.seconds === null ? null : Math.ceil(threat.seconds);
    const progress =
      threat.progress === null ? null : Math.round(threat.progress * 20) / 20;
    if (
      state.visible &&
      state.kind === threat.kind &&
      state.label === threat.label &&
      state.detail === threat.detail &&
      state.tone === threat.tone &&
      state.seconds === seconds &&
      state.progress === progress
    ) {
      return;
    }
    set({
      visible: true,
      kind: threat.kind,
      label: threat.label,
      detail: threat.detail,
      tone: threat.tone,
      seconds,
      progress,
    });
  },

  reset: () => set(initial),
}));

export function threatDistance(threat: Threat) {
  return threat.distance;
}
