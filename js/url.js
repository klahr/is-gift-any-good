// Turns the page state into a query string and back. No DOM access.
// Format: ?o=5&r=5&k=4&g=5-5-5&g=3-8-6, with one g (t-c-u) per gift.
import { DEFAULTS, MAX_GIFTS, createState, parseK } from "./state.js";

// Three values, where a minus sign belongs to its own value (-1-5-5).
const GIFT_PATTERN = /^(-?[^-]*)-(-?[^-]*)-(-?[^-]*)$/;

export function toQuery({ o, r, k, gifts }) {
  const params = new URLSearchParams({ o, r, k });
  for (const { t, c, u } of gifts) params.append("g", `${t}-${c}-${u}`);
  return `?${params}`;
}

// Always returns a valid state. Each missing or invalid value gets its default.
export function fromQuery(query) {
  const params = new URLSearchParams(query);
  const gifts = params.getAll("g").slice(0, MAX_GIFTS).map(parseGift);
  return {
    o: parseLevel(params.get("o"), DEFAULTS.o),
    r: parseLevel(params.get("r"), DEFAULTS.r),
    k: parseK(params.get("k")) ?? DEFAULTS.k,
    gifts: gifts.length ? gifts : createState().gifts,
  };
}

function parseGift(text) {
  const [t, c, u] = text.match(GIFT_PATTERN)?.slice(1) ?? text.split("-");
  return {
    t: parseLevel(t, DEFAULTS.t),
    c: parseLevel(c, DEFAULTS.c),
    u: parseLevel(u, DEFAULTS.u),
  };
}

// An integer 0–10. The text can be null or undefined.
function parseLevel(text, fallback) {
  return /^(?:\d|10)$/.test(text) ? Number(text) : fallback;
}
