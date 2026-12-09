/**
 * Camera shake. A tiny module so any impact can shake the view without a
 * React render or a prop chain.
 */
export const shakeState = {
  amount: 0,
};

export function addShake(amount: number) {
  shakeState.amount = Math.min(1.3, shakeState.amount + amount);
}

export function decayShake(dt: number) {
  shakeState.amount = Math.max(0, shakeState.amount - dt * 2.4);
}

export function resetShake() {
  shakeState.amount = 0;
}
