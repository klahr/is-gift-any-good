import assert from "node:assert/strict";
import { test } from "node:test";
import { createState, parseK } from "../js/state.js";

test("the default state has one gift and only numbers", () => {
  assert.deepEqual(createState(), { o: 5, r: 5, k: 4, gifts: [{ t: 5, c: 5, u: 5 }] });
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
