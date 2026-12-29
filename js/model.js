// The scoring model from BRIEF.md ("Modellen"). Pure calculation, no DOM access.

export const DEFAULT_K = 4;

// All inputs except k are on a 0–10 scale:
// o = occasion, r = relationship, t = time, c = cost, u = thought.
// k is the tolerance for social excess and must be greater than 0.
export function scoreGift({ o, r, k, t, c, u }) {
  if (!Number.isFinite(k) || k <= 0) {
    throw new RangeError(`k must be a finite number greater than 0, got ${k}`);
  }

  const M = 0.5 * o + 0.3 * r + 0.02 * (o * r);
  const E_u = (o * r) / 15;

  const C = c * Math.exp(-(Math.max(0, c - M) ** 2) / (2 * k));
  const T = t * Math.exp(-(Math.max(0, t - (M + 0.3 * r)) ** 2) / (4 * k));
  const U = u * Math.min(1, (u + 1) / (E_u + 1));

  const G = ((U + 1) / 11) * Math.sqrt(T ** 2 + C ** 2 + U ** 2);

  return { G, normalised: G / Math.sqrt(3), M, E_u, T, C, U };
}
