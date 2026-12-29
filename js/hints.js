// Hints on how to improve a gift, from the scoring model. No DOM access.
import { scoreGift } from "./model.js";
import { OCCASION_PHRASES, RELATIONSHIP_PHRASES } from "./scales.js";
import { SCORE_TOLERANCE } from "./state.js";

const MAX_LEVEL = 10;
const BOOST_TEXTS = { t: "More time", c: "Spend more", u: "More thought" };
const EXCESS_TEXTS = { t: "Spend less time", c: "Spend less" };

const beats = (score, other) => score - other > SCORE_TOLERANCE;

// Returns the candidate with the highest score, the first one if several share
// it, or null if none beats the current score.
function findBetter(candidates, current) {
  let better = null;
  for (const candidate of candidates) {
    if (beats(candidate.score, better?.score ?? current)) better = candidate;
  }
  return better;
}

// Both hints are { field, level, score }: the input to change, the level to
// change it to and the unrounded score that gives. Null means no such hint.
export function findHints(input) {
  const { normalised: score, M } = scoreGift(input);
  const tryLevel = (field, level) => ({
    field,
    level,
    score: scoreGift({ ...input, [field]: level }).normalised,
  });

  const raised = ["t", "c", "u"]
    .filter((field) => input[field] < MAX_LEVEL)
    .map((field) => tryLevel(field, input[field] + 1));

  // The most that fits, as in the model.
  const limits = { c: M, t: M + 0.3 * input.r };
  // Every lower level, since one step can make no difference far above the limit.
  const lowered = Object.keys(limits)
    .filter((field) => input[field] > limits[field])
    .flatMap((field) =>
      Array.from({ length: input[field] }, (_, level) => tryLevel(field, level)),
    );

  return { score, boost: findBetter(raised, score), excess: findBetter(lowered, score) };
}

// Returns the hints to show, as { field, text } and, for a boost that is visible
// at one decimal, the scores { from, to }. Empty if there is nothing to improve.
export function describeHints(input) {
  const { score, boost, excess } = findHints(input);
  const hints = [];
  if (boost) {
    const hint = { field: boost.field, text: BOOST_TEXTS[boost.field] };
    const from = score.toFixed(1);
    const to = boost.score.toFixed(1);
    hints.push(from === to ? hint : { ...hint, from, to });
  }
  if (excess) {
    // Blames whichever of the occasion and the relationship is smaller.
    const { o, r } = input;
    const context = o < r ? OCCASION_PHRASES[o] : RELATIONSHIP_PHRASES[r];
    hints.push({
      field: excess.field,
      text: `${EXCESS_TEXTS[excess.field]}: this is a lot for ${context}`,
    });
  }
  return hints;
}
