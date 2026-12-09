import { create } from 'zustand';
import { audio } from '../systems/audio';

interface SettingsState {
  muted: boolean;
  toggleMuted: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  muted: audio.isMuted,
  toggleMuted: () => {
    const muted = audio.toggleMuted();
    set({ muted });
    audio.play('ui');
  },
}));
