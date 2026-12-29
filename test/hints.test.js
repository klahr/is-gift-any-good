import assert from "node:assert/strict";
import { test } from "node:test";
import { describeHints, findHints } from "../js/hints.js";
import { scoreGift } from "../js/model.js";
import { OCCASION_PHRASES, RELATIONSHIP_PHRASES } from "../js/scales.js";

test("the boost is the single step that raises the score most", () => {
  const input = { o: 5, r: 5, k: 4, t: 3, c: 5, u: 3 };
  const { boost } = findHints(input);
  assert.equal(boost.field, "u");
  assert.equal(boost.level, 4);
  assert.deepEqual(describeHints(input)[0], {
    field: "u",
    text: "More thought",
    from: "1.4",
    to: "1.8",
  });
});

test("an input at 10 is never raised", () => {
  for (const field of ["t", "c", "u"]) {
    const input = { o: 10, r: 10, k: 4, t: 5, c: 5, u: 5, [field]: 10 };
    const { boost } = findHints(input);
    assert.ok(boost);
    assert.notEqual(boost.field, field);
    assert.ok(boost.level <= 10);
  }
});

test("a boost that doesn't show at one decimal has no numbers", () => {
  const [boost] = describeHints({ o: 0, r: 0, k: 4, t: 0, c: 0, u: 10 });
  assert.deepEqual(boost, { field: "t", text: "More time" });
});

test("excessive cost suggests the best lower level", () => {
  const input = { o: 5, r: 1, k: 4, t: 3, c: 8, u: 5 };
  const { excess } = findHints(input);
  assert.equal(excess.field, "c");
  const scores = Array.from({ length: 8 }, (_, c) => scoreGift({ ...input, c }).normalised);
  assert.equal(excess.score, Math.max(...scores));
  assert.equal(scores[excess.level], excess.score);
  assert.equal(
    describeHints(input).at(-1).text,
    "Spend less: this is a lot for a new colleague",
  );
});

test("excessive time has its own text", () => {
  const input = { o: 1, r: 5, k: 4, t: 10, c: 1, u: 5 };
  assert.equal(findHints(input).excess.field, "t");
  assert.equal(
    describeHints(input).at(-1).text,
    "Spend less time: this is a lot for a coffee catch-up",
  );
});

test("when both cost and time are excessive, the larger gain is shown", () => {
  const input = { o: 2, r: 2, k: 4, t: 10, c: 10, u: 5 };
  const bestWhenLowering = (field) =>
    Math.max(
      ...Array.from({ length: 10 }, (_, level) =>
        scoreGift({ ...input, [field]: level }).normalised,
      ),
    );
  const [time, cost] = [bestWhenLowering("t"), bestWhenLowering("c")];
  const current = scoreGift(input).normalised;
  assert.ok(time > current && cost > current && time !== cost);
  const { excess } = findHints(input);
  assert.equal(excess.field, time > cost ? "t" : "c");
  assert.equal(excess.score, Math.max(time, cost));
  assert.equal(describeHints(input).filter(({ text }) => text.includes("a lot")).length, 1);
});

test("cost far above the limit is found although one step makes no difference", () => {
  const input = { o: 2, r: 1, k: 0.1, t: 2, c: 10, u: 5 };
  const now = scoreGift(input).normalised;
  assert.ok(scoreGift({ ...input, c: 9 }).normalised - now < 1e-9);
  const { excess } = findHints(input);
  assert.equal(excess.field, "c");
  assert.equal(excess.level, 1);
});

test("there is no too-much hint when lowering doesn't help", () => {
  const input = { o: 5, r: 5, k: 4, t: 5, c: 5, u: 5 };
  assert.ok(input.c > scoreGift(input).M);
  assert.equal(findHints(input).excess, null);
});

test("a perfect gift has nothing to improve", () => {
  assert.deepEqual(describeHints({ o: 10, r: 10, k: 4, t: 10, c: 10, u: 10 }), []);
});

test("every occasion and relationship level has a phrase", () => {
  assert.equal(OCCASION_PHRASES.length, 11);
  assert.equal(RELATIONSHIP_PHRASES.length, 11);
});
