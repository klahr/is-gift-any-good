import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_K, scoreGift } from "../js/model.js";

function assertClose(actual, expected, tolerance) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test("the default k is 4", () => {
  assert.equal(DEFAULT_K, 4);
});

test("control case: a perfect gift gets the top score", () => {
  const { G, normalised } = scoreGift({ o: 10, r: 10, k: 4, t: 10, c: 10, u: 10 });
  assertClose(G, 17.32, 0.005);
  assertClose(normalised, 10, 1e-9);
});

test("control case: an expensive but thoughtless gift scores low", () => {
  const { G, normalised } = scoreGift({ o: 10, r: 10, k: 4, t: 0, c: 10, u: 0 });
  assertClose(G, 0.91, 0.005);
  assertClose(normalised, 0.52, 0.006);
});

test("an all-zero gift scores 0", () => {
  const { G, normalised } = scoreGift({ o: 0, r: 0, k: 4, t: 0, c: 0, u: 0 });
  assert.equal(G, 0);
  assert.equal(normalised, 0);
});

test("G stays within 0 and 10·√3 for every integer input at k = 4", () => {
  const max = 10 * Math.sqrt(3) + 1e-9; // Allow for floating-point rounding.
  for (let o = 0; o <= 10; o++)
    for (let r = 0; r <= 10; r++)
      for (let t = 0; t <= 10; t++)
        for (let c = 0; c <= 10; c++)
          for (let u = 0; u <= 10; u++) {
            const { G } = scoreGift({ o, r, k: 4, t, c, u });
            // Build the message only on failure; the loop has 161,051 cases.
            if (!(G >= 0 && G <= max)) {
              assert.fail(`G = ${G} for ${JSON.stringify({ o, r, t, c, u })}`);
            }
          }
});

test("cost and time above what is reasonable are both penalised", () => {
  // M = 3, so cost is 2 over: C = 5·e^(-4/8).
  // The time limit is 3 + 3 = 6, so time is 4 over: T = 10·e^(-16/16).
  // E_u = 0, so U = 10 and G = √(100·e^-2 + 25·e^-1 + 100).
  const { G, M, E_u, T, C, U } = scoreGift({ o: 0, r: 10, k: 4, t: 10, c: 5, u: 10 });
  assertClose(M, 3, 1e-9);
  assert.equal(E_u, 0);
  assertClose(C, 3.032653, 1e-6);
  assertClose(T, 3.678794, 1e-6);
  assert.equal(U, 10);
  assertClose(G, 11.07838, 1e-5);
});

test("U is reduced when thought is below expectation", () => {
  // E_u = 30/15 = 2, so U = 1·(1 + 1)/(2 + 1) = 2/3.
  // M = 2.5 + 1.8 + 0.6 = 4.9, so time and cost are not penalised.
  // G = ((2/3 + 1)/11)·√(9 + 16 + 4/9).
  const { G, M, E_u, T, C, U } = scoreGift({ o: 5, r: 6, k: 4, t: 3, c: 4, u: 1 });
  assertClose(M, 4.9, 1e-9);
  assert.equal(E_u, 2);
  assert.equal(T, 3);
  assert.equal(C, 4);
  assertClose(U, 2 / 3, 1e-9);
  assertClose(G, 0.76428, 1e-5);
});

test("a higher k is milder on an over-expensive gift", () => {
  const gift = { o: 2, r: 1, t: 1, c: 5, u: 5 };
  const strict = scoreGift({ ...gift, k: 2 });
  const mild = scoreGift({ ...gift, k: 8 });
  assert.ok(mild.C > strict.C);
  assert.ok(mild.C < gift.c);
  assert.ok(mild.G > strict.G);
});

test("an invalid k throws a RangeError", () => {
  for (const k of [0, -1, NaN, Infinity, -Infinity, undefined, null, "4"]) {
    assert.throws(
      () => scoreGift({ o: 5, r: 5, k, t: 5, c: 5, u: 5 }),
      RangeError,
      `k = ${k}`,
    );
  }
});
