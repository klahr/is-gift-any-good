// The page state and its defaults. No DOM access.
import { DEFAULT_K } from "./model.js";

export const DEFAULTS = { o: 5, r: 5, k: DEFAULT_K, t: 5, c: 5, u: 5 };

// Every value in the state is a number, never a string.
export function createState() {
  const { o, r, k, t, c, u } = DEFAULTS;
  return { o, r, k, gifts: [{ t, c, u }] };
}

// Returns the text as a number, or null if it isn't a valid k.
export function parseK(text) {
  const k = Number(text); // An empty string becomes 0, which is invalid too.
  return Number.isFinite(k) && k > 0 ? k : null;
}
