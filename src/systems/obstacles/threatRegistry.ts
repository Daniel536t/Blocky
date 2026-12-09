/**
 * Non-reactive HUD feed for the obstacle nearest to the player. Every obstacle
 * writes a small record each frame; one sync call picks the closest one and
 * only touches the store when a visible value changes.
 */
export type ThreatKind = 'crusher' | 'hammer' | 'floor';
export type ThreatTone = 'calm' | 'warning' | 'active';

export interface Threat {
  id: string;
  kind: ThreatKind;
  label: string;
  detail: string;
  tone: ThreatTone;
  seconds: number | null;
  progress: number | null;
  /** Distance from the player. Lower wins. */
  distance: number;
}

const threats = new Map<string, Threat>();

export function setThreat(id: string, threat: Threat) {
  threats.set(id, threat);
}

export function clearThreat(id: string) {
  threats.delete(id);
}

export function resetThreats() {
  threats.clear();
}

export function nearestThreat(maxDistance = 30): Threat | null {
  let best: Threat | null = null;
  threats.forEach((threat) => {
    if (threat.distance < 0 || threat.distance > maxDistance) return;
    if (!best || threat.distance < best.distance) best = threat;
  });
  return best;
}
