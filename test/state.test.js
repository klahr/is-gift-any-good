import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_GIFTS, addGift, createState, findBest, giftName, parseK, parseName, removeGift } from "../js/state.js";

test("the default state has one unnamed gift", () => {
  assert.deepEqual(createState(), { o: 5, r: 5, k: 4, gifts: [{ name: "", t: 5, c: 5, u: 5 }] });
});

test("parseK returns a valid k as a number", () => {
  assert.equal(parseK("4"), 4);
  assert.equal(parseK("0.5"), 0.5);
});

test("parseK rejects empty, non-numeric and non-positive text", () => {
  for (const text of ["", " ", "abc", "4x", "0", "-1", "Infinity"]) {
    assert.equal(parseK(text), null, `"${text}"`);
  }
});

test("parseName keeps a name on one line, within the maximum length", () => {
  assert.equal(parseName("  A  good\n book "), "A good book");
  assert.equal(parseName(" "), "");
  assert.equal(parseName("🎁".repeat(41)), "🎁".repeat(40));
});

test("giftName falls back to the gift's number", () => {
  assert.equal(giftName({ name: "Book" }, 1), "Book");
  assert.equal(giftName({ name: "" }, 1), "Gift 2");
});

const gift = (t) => ({ t, c: 5, u: 5 });

test("addGift adds a default gift last, without changing the list it got", () => {
  const gifts = [gift(1)];
  assert.deepEqual(addGift(gifts), [gift(1), { name: "", t: 5, c: 5, u: 5 }]);
  assert.deepEqual(gifts, [gift(1)]);
});

test("added gifts are separate objects", () => {
  const [a, b] = addGift(addGift([]));
  assert.notEqual(a, b);
});

test("addGift stops at the maximum", () => {
  let gifts = [];
  for (let i = 0; i < MAX_GIFTS + 1; i++) gifts = addGift(gifts);
  assert.equal(MAX_GIFTS, 4);
  assert.equal(gifts.length, 4);
});

test("removeGift removes the gift at the index, without changing the list it got", () => {
  const gifts = [gift(1), gift(2), gift(3)];
  assert.deepEqual(removeGift(gifts, 1), [gift(1), gift(3)]);
  assert.equal(gifts.length, 3);
});

test("removeGift keeps the last remaining gift", () => {
  assert.deepEqual(removeGift([gift(1)], 0), [gift(1)]);
});

test("findBest returns the highest score, and every tie", () => {
  assert.deepEqual(findBest([1, 3, 2]), [1]);
  assert.deepEqual(findBest([3, 1, 3]), [0, 2]);
  assert.deepEqual(findBest([0, 0]), [0, 1]);
});

test("findBest ignores floating-point noise but not differences hidden by rounding", () => {
  assert.deepEqual(findBest([0.1 + 0.2, 0.3]), [0, 1]);
  assert.deepEqual(findBest([6.41, 6.42]), [1]);
});

test("findBest has nothing to mark with fewer than two scores", () => {
  assert.deepEqual(findBest([]), []);
  assert.deepEqual(findBest([5]), []);
});
