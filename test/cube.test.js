import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_ROTATION, arrowHead, describeGifts, drawCube, placeBadges, project, rotate, tickOffset,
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
  const drawing = draw([{ number: 1, name: "Gift 1", color: "red", weighted: ZERO, input: ZERO }]);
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
    ["red", "blue"].map((color, i) => ({ number: i + 1, name: color, color, weighted: vector, input: vector })),
  );
  assert.equal(drawing.withClass("cube-edge").length, 9);
  assert.equal(drawing.withClass("cube-axis").length, 3);
  assert.equal(drawing.withClass("cube-arrow").length, 2);
  assert.equal(drawing.withClass("cube-input").length, 2);
  const styles = drawing.all().map((node) => node.attributes.style).filter(Boolean);
  assert.deepEqual(styles, ["color: red", "color: blue", "color: red", "color: blue"]); // Arrows, then badges.
  assert.deepEqual(drawing.withClass("cube-number").map((node) => node.children), [["1"], ["2"]]);
});

test("the text alternative has the values of both vectors", () => {
  const text = describeGifts([
    { name: "Gift", color: "red", weighted: { t: 3.04, c: 4, u: 0.667 }, input: { t: 5, c: 4, u: 1 } },
  ]);
  assert.match(text, /Gift: time 3\.0, cost 4\.0, thought 0\.7 after social context/);
  assert.match(text, /time 5, cost 4, thought 1 as chosen/);
});

test("a badge sits past the tip, in the arrow's direction", () => {
  const [badge] = placeBadges({ x: 0, y: 0 }, [{ x: 50, y: 0 }]);
  assertPoint(badge, 70, 0);
});

test("badges never overlap, also when arrows end at the same point", () => {
  const same = { t: 5, c: 5, u: 5 };
  const near = [same, { t: 5.5, c: 5, u: 5 }, { t: 5, c: 5.5, u: 5 }, { t: 5, c: 5, u: 5.5 }];
  const sets = [Array(4).fill(same), near, Array(4).fill(ZERO), Array(4).fill({ t: 10, c: 10, u: 10 })];
  for (const points of sets) {
    for (let yaw = 0; yaw < 2 * Math.PI; yaw += 0.2) {
      for (const pitch of [-Math.PI / 2, -0.6, 0, Math.PI / 8, Math.PI / 2]) {
        const gifts = points.map((point, i) => (
          { number: i + 1, name: "", color: "red", weighted: point, input: point }
        ));
        const badges = draw(gifts, { yaw, pitch }).withClass("cube-badge")
          .map(({ attributes }) => ({ x: Number(attributes.cx), y: Number(attributes.cy) }));
        assert.equal(badges.length, 4);
        badges.forEach((a, i) => {
          assert.ok(Math.abs(a.x) <= 178 && Math.abs(a.y) <= 153, "inside the drawing");
          for (const b of badges.slice(i + 1)) {
            assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 22, `overlap at yaw ${yaw}, pitch ${pitch}`);
          }
        });
      }
    }
  }
});
