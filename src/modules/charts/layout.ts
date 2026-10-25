/** Shared defaults for motion and geometry; per-chart options live in the spec. */
export const chartMotion = {
  easeOut: [0.22, 1, 0.36, 1] as [number, number, number, number],
  switchSeconds: 0.18,
  enterSeconds: 0.46,
  revealMs: 650,
  loadingCycleSeconds: 0.9,
};

export const cartesianMargin = { top: 8, right: 16, bottom: 36, left: 40 };

export function getBarGeometry(bandwidth: number, seriesCount: number) {
  const count = Math.max(1, seriesCount);
  const gap = Math.min(4, bandwidth / (2 * count));
  return { gap, width: Math.max(0, (bandwidth - (count - 1) * gap) / count) };
}
