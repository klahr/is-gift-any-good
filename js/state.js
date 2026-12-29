// The page state and its defaults. No DOM access.
import { DEFAULT_K } from "./model.js";

export const MAX_GIFTS = 4;
export const MAX_NAME_LENGTH = 40;

// Far below any difference that matters, far above floating-point noise.
export const SCORE_TOLERANCE = 1e-9;

export const DEFAULTS = { o: 5, r: 5, k: DEFAULT_K, t: 5, c: 5, u: 5 };

// Every value in the state is a number, except a gift's name. An empty name
// means that the gift goes by its number.
export function createState() {
  const { o, r, k } = DEFAULTS;
  return { o, r, k, gifts: addGift([]) };
}

// Returns the gifts with a default gift added last, or unchanged if it's full.
export function addGift(gifts) {
  if (gifts.length >= MAX_GIFTS) return gifts;
  const { t, c, u } = DEFAULTS;
  return [...gifts, { name: "", t, c, u }];
}

// Returns the gifts without the one at index, or unchanged if it's the only one.
export function removeGift(gifts, index) {
  return gifts.length > 1 ? gifts.filter((_, i) => i !== index) : gifts;
}

// Returns the indexes of the highest unrounded scores, ties included. There is
// nothing to compare with fewer than two scores, so the list is then empty.
export function findBest(scores) {
  if (scores.length < 2) return [];
  const highest = Math.max(...scores);
  return scores.flatMap((score, i) => (highest - score <= SCORE_TOLERANCE ? [i] : []));
}

// Returns the text as a name on one line, without surplus spaces or length.
export function parseName(text) {
  // Spread into whole characters, so an emoji is never cut in half.
  return [...text.replace(/\s+/g, " ").trim()].slice(0, MAX_NAME_LENGTH).join("").trim();
}

// Returns what to call the gift at index.
export function giftName({ name }, index) {
  return name || `Gift ${index + 1}`;
}

// Returns the text as a number, or null if it isn't a valid k.
export function parseK(text) {
  const k = Number(text); // An empty string becomes 0, which is invalid too.
  return Number.isFinite(k) && k > 0 ? k : null;
}
