import assert from "node:assert/strict";
import { test } from "node:test";
import { SCALES, optionText } from "../js/scales.js";

test("there is a scale for each of o, r, t, c and u", () => {
  assert.deepEqual(Object.keys(SCALES).sort(), ["c", "o", "r", "t", "u"]);
});

test("every scale has 11 non-empty, unique texts", () => {
  for (const [field, texts] of Object.entries(SCALES)) {
    assert.equal(texts.length, 11, field);
    for (const text of texts) assert.ok(text.trim(), `${field} has an empty text`);
    assert.equal(new Set(texts.map((text) => text.trim().toLowerCase())).size, 11, field);
  }
});

test("the anchors fixed by the brief are right", () => {
  assert.equal(SCALES.r[1], "new colleague");
  assert.equal(SCALES.r[10], "life partner or best friend");
  assert.equal(SCALES.o[2], "everyday dinner");
  assert.equal(SCALES.o[10], "wedding");
});

test("options are marked as examples, except level 0", () => {
  assert.equal(optionText("o", 0), "0 – No occasion");
  assert.equal(optionText("o", 5), "5 – e.g. birthday");
  assert.equal(optionText("r", 10), "10 – e.g. life partner or best friend");
});
