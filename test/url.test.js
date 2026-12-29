import assert from "node:assert/strict";
import { test } from "node:test";
import { createState } from "../js/state.js";
import { fromQuery, toQuery } from "../js/url.js";

const DEFAULT_GIFT = { name: "", t: 5, c: 5, u: 5 };

test("toQuery writes one g per gift, in the order t-c-u", () => {
  const state = { o: 5, r: 6, k: 4, gifts: [DEFAULT_GIFT, { name: "", t: 3, c: 8, u: 6 }] };
  assert.equal(toQuery(state), "?o=5&r=6&k=4&g=5-5-5&g=3-8-6");
});

test("a state survives the round trip", () => {
  const gifts = [
    { name: "", t: 0, c: 10, u: 3 },
    { name: "", t: 10, c: 0, u: 10 },
    { name: "", t: 1, c: 2, u: 3 },
    { name: "", t: 7, c: 8, u: 9 },
  ];
  const states = [
    { o: 0, r: 10, k: 4, gifts: gifts.slice(0, 1) },
    { o: 10, r: 0, k: 2.75, gifts },
    { o: 1, r: 2, k: 1e21, gifts }, // Written as 1e+21, where + must be escaped.
    { o: 1, r: 2, k: 1e-7, gifts },
  ];
  for (const state of states) assert.deepEqual(fromQuery(toQuery(state)), state);
});

test("a name survives the round trip, whatever it contains", () => {
  for (const name of ["Book", "7", "-", "Hand-knitted - blue", "Tea & cake = 100% + #1", "🎁 Överraskning"]) {
    const gifts = [{ name, t: 1, c: 2, u: 3 }, DEFAULT_GIFT];
    assert.deepEqual(fromQuery(toQuery({ o: 1, r: 2, k: 4, gifts })).gifts, gifts, name);
  }
});

test("a name in the link is cleaned up", () => {
  const { gifts } = fromQuery(`?g=1-2-3-%20A%0Ab%20&g=1-2-3-${"x".repeat(50)}&g=1-2-3-`);
  assert.deepEqual(gifts.map(({ name }) => name), ["A b", "x".repeat(40), ""]);
});

test("an empty query gives the default state", () => {
  for (const query of ["", "?"]) assert.deepEqual(fromQuery(query), createState());
});

test("an invalid o or r gets its default without affecting the rest", () => {
  for (const bad of ["11", "-1", "5.5", "abc", "", "%20", "1e1", "0x5", "Infinity", "%E0%A4%A"]) {
    const rest = { k: 2, gifts: [{ name: "", t: 1, c: 2, u: 3 }] };
    assert.deepEqual(fromQuery(`?o=${bad}&r=7&k=2&g=1-2-3`), { o: 5, r: 7, ...rest }, `o=${bad}`);
    assert.deepEqual(fromQuery(`?o=7&r=${bad}&k=2&g=1-2-3`), { o: 7, r: 5, ...rest }, `r=${bad}`);
  }
});

test("an invalid k gets its default without affecting the rest", () => {
  for (const bad of ["0", "-1", "Infinity", "NaN", "abc", ""]) {
    assert.deepEqual(
      fromQuery(`?o=1&r=2&k=${bad}&g=1-2-3`),
      { o: 1, r: 2, k: 4, gifts: [{ name: "", t: 1, c: 2, u: 3 }] },
      `k=${bad}`,
    );
  }
});

test("missing values get their defaults", () => {
  assert.deepEqual(fromQuery("?r=8"), { o: 5, r: 8, k: 4, gifts: [DEFAULT_GIFT] });
});

test("an invalid or missing part of a gift gets its default, the others are kept", () => {
  const cases = {
    "": [5, 5, 5],
    abc: [5, 5, 5],
    1: [1, 5, 5],
    "1-2": [1, 2, 5],
    "1-2-": [1, 2, 5],
    "1--3": [1, 5, 3],
    "-2-3": [5, 2, 3],
    "11-2-3": [5, 2, 3],
    "1-2.5-3": [1, 5, 3],
    "1-x-3": [1, 5, 3],
    "-1-2-3": [5, 2, 3],
    "1--2-3": [1, 5, 3],
    "1-2--3": [1, 2, 5],
  };
  for (const [text, [t, c, u]] of Object.entries(cases)) {
    const { gifts } = fromQuery(`?g=${text}&g=9-9-9`);
    assert.deepEqual(gifts, [{ name: "", t, c, u }, { name: "", t: 9, c: 9, u: 9 }], `g=${text}`);
  }
});

test("gifts beyond the fourth are ignored", () => {
  const { gifts } = fromQuery("?g=1-1-1&g=2-2-2&g=3-3-3&g=4-4-4&g=6-6-6");
  assert.deepEqual(gifts.map(({ t }) => t), [1, 2, 3, 4]);
});
