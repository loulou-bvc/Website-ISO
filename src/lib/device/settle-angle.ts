const TURN = 2 * Math.PI;

/** Angle du tour complet le plus proche : la voiture revient de face après sa rotation de présentation. */
export function settleAngle(angle: number): number {
  return Math.round(angle / TURN) * TURN || 0;
}
