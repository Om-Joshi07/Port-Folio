// Hero choreography: how each part responds to scroll progress (0..1).
const span = (p, from, to) => {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export const eruptionAt = (p) => span(p, 0.03, 0.5);
export const nameAt = (p) => span(p, 0.1, 0.48);
export const climbAt = (p) => span(p, 0.62, 1);
export const copyAt = (p) => 1 - span(p, 0.56, 0.68);
export const hintAt = (p) => 1 - span(p, 0.0, 0.07);
export const veilAt = (p) => span(p, 0.86, 1);

// The fully erupted frame, shown as a still when motion is reduced.
export const STILL = 0.55;
