import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_ROTATION, arrowHead, describeGifts, drawCube, project, rotate, tickOffset,
} from "../js/cube.js";

const FRONT = { yaw: 0, pitch: 0 };
const ZERO = { t: 0, c: 0, u: 0 };

function assertPoint(actual, x, y) {
  assert.ok(
    Math.abs(actual.x - x) < 1e-9 && Math.abs(actual.y - y) < 1e-9,
    `expected ${JSON.stringify(actual)} to be ${x}, ${y}`,
  );
}

// Just enough DOM for drawCube.
class FakeNode {
  constructor(name) {
    this.name = name;
    this.attributes = {};
    this.children = [];
  }
  setAttribute(key, value) {
    this.attributes[key] = String(value);
  }
  append(...children) {
    this.children.push(...children);
  }
  replaceChildren(...children) {
    this.children = children;
  }
  all() {
    return [this, ...this.children.flatMap((child) => (child instanceof FakeNode ? child.all() : []))];
  }
  withClass(className) {
    return this.all().filter((node) => node.attributes.class === className);
  }
}

function draw(gifts, rotation = DEFAULT_ROTATION) {
  globalThis.document = { createElementNS: (_, name) => new FakeNode(name) };
  try {
    const target = new FakeNode("g");
    drawCube(target, gifts, rotation);
    return target;
  } finally {
    delete globalThis.document;
  }
}

test("the centre of the cube stays at 0,0 in every rotation", () => {
  for (const yaw of [0, 1, 4]) {
    for (const pitch of [-1, 0, 1]) {
      assertPoint(project({ t: 5, c: 5, u: 5 }, { yaw, pitch }), 0, 0);
    }
  }
});

test("from the front, time points right, thought up and cost straight away", () => {
  assertPoint(project(ZERO, FRONT), -75, 75);
  assertPoint(project({ ...ZERO, t: 10 }, FRONT), 75, 75);
  assertPoint(project({ ...ZERO, u: 10 }, FRONT), -75, -75);
  assertPoint(project({ ...ZERO, c: 10 }, FRONT), -75, 75);
});

test("a quarter turn makes cost point right", () => {
  const rotation = { yaw: Math.PI / 2, pitch: 0 };
  assertPoint(project(ZERO, rotation), -75, 75);
  assertPoint(project({ ...ZERO, c: 10 }, rotation), 75, 75);
});

test("from straight above, cost points up and thought is hidden", () => {
  const rotation = { yaw: 0, pitch: Math.PI / 2 };
  assertPoint(project(ZERO, rotation), -75, 75);
  assertPoint(project({ ...ZERO, c: 10 }, rotation), -75, -75);
  assertPoint(project({ ...ZERO, u: 10 }, rotation), -75, 75);
});

test("the near side follows the drag direction", () => {
  const near = { t: 5, c: 0, u: 5 };
  assert.ok(project(near, rotate(FRONT, 0.1, 0)).x > 0);
  assert.ok(project(near, rotate(FRONT, 0, 0.1)).y > 0);
});

test("the pitch stops straight above and below", () => {
  assert.equal(rotate(FRONT, 0, 9).pitch, Math.PI / 2);
  assert.equal(rotate(FRONT, 0, -9).pitch, -Math.PI / 2);
});

test("an arrowhead points at the tip and shrinks with a short arrow", () => {
  const [tip, left, right] = arrowHead({ x: 0, y: 0 }, { x: 100, y: 0 });
  assertPoint(tip, 100, 0);
  assertPoint(left, 87, 5.5);
  assertPoint(right, 87, -5.5);
  assertPoint(arrowHead({ x: 0, y: 0 }, { x: 6.5, y: 0 })[1], 0, 2.75);
});

test("an arrow without length has no head", () => {
  assert.equal(arrowHead({ x: 3, y: 4 }, { x: 3, y: 4 }), null);
});

test("an axis's numbers sit beside it, away from the centre", () => {
  assertPoint(tickOffset({ x: -75, y: 75 }, { x: 75, y: 75 }), 0, 13);
  assertPoint(tickOffset({ x: -75, y: 75 }, { x: -75, y: -75 }), -13, 0);
  assertPoint(tickOffset({ x: -75, y: 75 }, { x: -75, y: 75 }), 0, 0);
});

test("an all-zero gift draws as a dot, without NaN", () => {
  const drawing = draw([{ name: "Gift", color: "red", weighted: ZERO, input: ZERO }]);
  assert.equal(drawing.withClass("cube-arrow").length, 0);
  assert.equal(drawing.withClass("cube-dot").length, 4); // Three on the axes and the tip.
  for (const node of drawing.all()) {
    for (const value of Object.values(node.attributes)) {
      assert.doesNotMatch(value, /NaN|undefined|Infinity/);
    }
  }
});

test("the cube has 12 edges, and every gift is drawn in its own colour", () => {
  const vector = { t: 3, c: 4, u: 5 };
  const drawing = draw(
    ["red", "blue"].map((color) => ({ name: color, color, weighted: vector, input: vector })),
  );
  assert.equal(drawing.withClass("cube-edge").length, 9);
  assert.equal(drawing.withClass("cube-axis").length, 3);
  assert.equal(drawing.withClass("cube-arrow").length, 2);
  assert.equal(drawing.withClass("cube-input").length, 2);
  const styles = drawing.all().map((node) => node.attributes.style).filter(Boolean);
  assert.deepEqual(styles, ["color: red", "color: blue"]);
});

test("the text alternative has the values of both vectors", () => {
  const text = describeGifts([
    { name: "Gift", color: "red", weighted: { t: 3.04, c: 4, u: 0.667 }, input: { t: 5, c: 4, u: 1 } },
  ]);
  assert.match(text, /Gift: time 3\.0, cost 4\.0, thought 0\.7 after social context/);
  assert.match(text, /time 5, cost 4, thought 1 as chosen/);
});
