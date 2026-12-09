import { create } from 'zustand';

/**
 * Raw input state. Kept outside React renders: the player reads it every frame
 * with getState(), so moving the joystick never re-renders the 3D scene.
 */
type MoveKey = 'forward' | 'backward' | 'left' | 'right';

interface InputState {
  keys: Record<MoveKey, boolean>;
  analogX: number;
  analogY: number;
  jumpQueued: boolean;
  /** True while the jump control is held down (for variable jump height). */
  jumpHeld: boolean;

  setKey: (key: MoveKey, pressed: boolean) => void;
  setAnalog: (x: number, y: number) => void;
  clearAnalog: () => void;
  requestJump: () => void;
  releaseJump: () => void;
  consumeJump: () => boolean;
  reset: () => void;
}

const emptyKeys: Record<MoveKey, boolean> = {
  forward: false,
  backward: false,
  left: false,
  right: false,
};

export const useInputStore = create<InputState>((set, get) => ({
  keys: { ...emptyKeys },
  analogX: 0,
  analogY: 0,
  jumpQueued: false,
  jumpHeld: false,

  setKey: (key, pressed) => {
    if (get().keys[key] === pressed) return;
    set((state) => ({ keys: { ...state.keys, [key]: pressed } }));
  },

  setAnalog: (x, y) => set({ analogX: x, analogY: y }),
  clearAnalog: () => set({ analogX: 0, analogY: 0 }),
  requestJump: () => set({ jumpQueued: true, jumpHeld: true }),
  releaseJump: () => set({ jumpHeld: false }),

  consumeJump: () => {
    if (!get().jumpQueued) return false;
    set({ jumpQueued: false });
    return true;
  },

  reset: () =>
    set({ keys: { ...emptyKeys }, analogX: 0, analogY: 0, jumpQueued: false, jumpHeld: false }),
}));

export interface MoveVector {
  x: number;
  z: number;
}

/** Combined keyboard + joystick direction, clamped to unit length. */
export function readMoveVector(): MoveVector {
  const { keys, analogX, analogY } = useInputStore.getState();
  let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + analogX;
  let z = (keys.backward ? 1 : 0) - (keys.forward ? 1 : 0) - analogY;
  const length = Math.hypot(x, z);
  if (length > 1) {
    x /= length;
    z /= length;
  }
  return { x, z };
}
