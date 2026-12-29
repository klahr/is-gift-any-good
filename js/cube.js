// The 3D cube that shows gifts as vectors from the origin. Points are
// { t, c, u } on the 0–10 scales: time, cost and thought.

const SVG_NS = "http://www.w3.org/2000/svg";
const SIZE = 10;
const UNIT = 15; // SVG units per step on the scale.
const HEAD_LENGTH = 13;
const HEAD_HALF_WIDTH = 5.5;
const DRAG_SPEED = 0.01; // Radians per pixel.
const TOUCH_SLOP = 8; // Pixels sideways before a touch turns the cube.
const KEY_STEP = Math.PI / 36;
const TICK_DISTANCE = 13;
const BADGE_RADIUS = 11;
const BADGE_GAP = 2;
// The badges must stay inside the viewBox, also with their outline.
const VIEW = { x: 190, y: 165 };

const ORIGIN = { t: 0, c: 0, u: 0 };
const AXES = [
  { axis: "t", name: "Time" },
  { axis: "c", name: "Cost" },
  { axis: "u", name: "Thought" },
];

// The origin is at the front, with time to the right, cost going back to the
// left and thought pointing up. This keeps the axes clear of most arrows.
export const DEFAULT_ROTATION = { yaw: -Math.PI / 9, pitch: Math.PI / 8 };

// Turns a 3D point into 2D SVG coordinates (y points down), with the centre of
// the cube at 0,0. There is no perspective, so equal lengths stay comparable.
export function project({ t, c, u }, { yaw, pitch }) {
  const half = SIZE / 2;
  const right = (t - half) * Math.cos(yaw) + (c - half) * Math.sin(yaw);
  const away = (c - half) * Math.cos(yaw) - (t - half) * Math.sin(yaw);
  const up = (u - half) * Math.cos(pitch) + away * Math.sin(pitch);
  return { x: right * UNIT, y: -up * UNIT };
}

// Turns the cube as if its near side followed a movement of dx, dy radians.
// The pitch stops straight above and straight below, so it never flips over.
export function rotate({ yaw, pitch }, dx, dy) {
  const limit = Math.PI / 2;
  return { yaw: yaw - dx, pitch: Math.min(limit, Math.max(-limit, pitch + dy)) };
}

// The three corners of an arrowhead in 2D, or null if the arrow is too short to
// have a direction: an all-zero gift, or an arrow seen end-on.
export function arrowHead(from, to) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length < 1) return null;
  const dx = (to.x - from.x) / length;
  const dy = (to.y - from.y) / length;
  const size = Math.min(1, length / HEAD_LENGTH);
  const baseX = to.x - dx * HEAD_LENGTH * size;
  const baseY = to.y - dy * HEAD_LENGTH * size;
  const side = HEAD_HALF_WIDTH * size;
  return [
    to,
    { x: baseX - dy * side, y: baseY + dx * side },
    { x: baseX + dy * side, y: baseY - dx * side },
  ];
}

// How far to move an axis's numbers in 2D: at right angles to the axis, on the
// side facing away from the centre of the cube. Zero for an axis seen end-on.
export function tickOffset(from, to) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length < 1) return { x: 0, y: 0 };
  const x = ((to.y - from.y) / length) * TICK_DISTANCE;
  const y = (-(to.x - from.x) / length) * TICK_DISTANCE;
  return x * from.x + y * from.y >= 0 ? { x, y } : { x: -x, y: -y };
}

// How much space there is between a badge centred on a point and a box
// { x, y, halfWidth, halfHeight }. Negative when they overlap.
function clearance(point, { x, y, halfWidth, halfHeight }) {
  const dx = Math.max(0, Math.abs(point.x - x) - halfWidth);
  const dy = Math.max(0, Math.abs(point.y - y) - halfHeight);
  return Math.hypot(dx, dy) - BADGE_RADIUS;
}

// Where to put each arrow's number badge in 2D: past the tip if there is room,
// otherwise turned around the tip, step by step, until it is clear of the
// other badges, the arrow tips and the obstacles (boxes, see clearance).
export function placeBadges(origin, tips, obstacles = []) {
  const taken = [
    ...obstacles,
    ...tips.map(({ x, y }) => ({ x, y, halfWidth: 4, halfHeight: 4 })),
  ];
  return tips.map((tip) => {
    const length = Math.hypot(tip.x - origin.x, tip.y - origin.y);
    // An arrow without a direction gets its badge straight above.
    const direction = length < 1 ? -Math.PI / 2 : Math.atan2(tip.y - origin.y, tip.x - origin.x);
    let best = null;
    for (const distance of [20, 32, 44]) {
      for (const step of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
        const angle = direction + (step * Math.PI) / 6;
        const x = tip.x + Math.cos(angle) * distance;
        const y = tip.y + Math.sin(angle) * distance;
        const margin = BADGE_RADIUS + BADGE_GAP;
        if (Math.abs(x) > VIEW.x - margin || Math.abs(y) > VIEW.y - margin) continue;
        const space = Math.min(...taken.map((box) => clearance({ x, y }, box)), BADGE_GAP);
        if (!best || space > best.space + 1e-9) best = { x, y, space };
      }
    }
    const { x, y } = best;
    // A square around the badge, so the next badges keep clear of all of it.
    taken.push({ x, y, halfWidth: BADGE_RADIUS, halfHeight: BADGE_RADIUS });
    return { x, y };
  });
}

// The text alternative for the drawing.
export function describeGifts(gifts) {
  const values = ({ t, c, u }, digits) =>
    `time ${t.toFixed(digits)}, cost ${c.toFixed(digits)}, thought ${u.toFixed(digits)}`;
  const texts = gifts.map(
    ({ name, weighted, input }) =>
      `${name}: ${values(weighted, 1)} after social context; ${values(input, 0)} as chosen.`,
  );
  return ["3D cube with the axes time, cost and thought, each from 0 to 10.", ...texts].join(" ");
}

function element(name, attributes = {}, children = []) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

function line(className, from, to) {
  return element("line", { class: className, x1: from.x, y1: from.y, x2: to.x, y2: to.y });
}

function dot(className, { x, y }, r) {
  return element("circle", { class: className, cx: x, cy: y, r });
}

function label(className, { x, y }, text) {
  return element("text", { class: className, x, y }, [text]);
}

// The 12 edges: four parallel to each axis. The three from the origin are the axes.
function drawFrame(to2d) {
  const edges = [];
  const axes = [];
  const labels = [label("cube-tick", to2d({ t: -0.8, c: -0.8, u: -0.8 }), "0")];
  for (const { axis, name } of AXES) {
    const [a, b] = AXES.map((other) => other.axis).filter((other) => other !== axis);
    for (const [i, j] of [[0, 0], [0, SIZE], [SIZE, 0], [SIZE, SIZE]]) {
      const isAxis = i === 0 && j === 0;
      const start = { [axis]: 0, [a]: i, [b]: j };
      const edge = line(isAxis ? "cube-axis" : "cube-edge", to2d(start), to2d({ ...start, [axis]: SIZE }));
      (isAxis ? axes : edges).push(edge);
    }
    const offset = tickOffset(to2d(ORIGIN), to2d({ ...ORIGIN, [axis]: SIZE }));
    for (const value of [SIZE / 2, SIZE]) {
      const { x, y } = to2d({ ...ORIGIN, [axis]: value });
      labels.push(label("cube-tick", { x: x + offset.x, y: y + offset.y }, value));
    }
    labels.push(label("cube-name", to2d({ ...ORIGIN, [axis]: SIZE + 1.8 }), name));
  }
  return [...edges, ...axes, ...labels];
}

function drawGift({ color, weighted, input }, to2d) {
  const { t, c, u } = weighted;
  const origin = to2d(ORIGIN);
  const tip = to2d(weighted);
  const floor = to2d({ t, c, u: 0 });
  const onAxes = [{ ...ORIGIN, t }, { ...ORIGIN, c }, { ...ORIGIN, u }].map(to2d);
  const [onTime, onCost, onThought] = onAxes;

  const head = arrowHead(origin, tip);
  // The shaft stops inside the head, so its end doesn't blunt the point.
  const shaftEnd = head && { x: (head[1].x + head[2].x) / 2, y: (head[1].y + head[2].y) / 2 };
  const arrow = head
    ? [
        line("cube-arrow", origin, shaftEnd),
        element("polygon", { class: "cube-dot", points: head.map(({ x, y }) => `${x},${y}`).join(" ") }),
      ]
    : [dot("cube-dot", tip, 4)];

  return element("g", { style: `color: ${color}` }, [
    line("cube-guide", tip, floor),
    line("cube-guide", floor, onTime),
    line("cube-guide", floor, onCost),
    line("cube-guide", tip, onThought),
    ...onAxes.map((point) => dot("cube-dot", point, 2.5)),
    line("cube-input", origin, to2d(input)),
    ...arrow,
  ]);
}

// The space the axis names and numbers take up, roughly, as boxes.
function axisTextBoxes(to2d) {
  return AXES.flatMap(({ axis }) => {
    const offset = tickOffset(to2d(ORIGIN), to2d({ ...ORIGIN, [axis]: SIZE }));
    const ticks = [SIZE / 2, SIZE].map((value) => {
      const { x, y } = to2d({ ...ORIGIN, [axis]: value });
      return { x: x + offset.x, y: y + offset.y, halfWidth: 8, halfHeight: 6 };
    });
    const name = to2d({ ...ORIGIN, [axis]: SIZE + 1.8 });
    return [...ticks, { ...name, halfWidth: 28, halfHeight: 8 }];
  });
}

// The gifts' numbers, on top of everything else so no arrow covers them.
function drawBadges(gifts, to2d) {
  const tips = gifts.map(({ weighted }) => to2d(weighted));
  return placeBadges(to2d(ORIGIN), tips, axisTextBoxes(to2d)).map((point, i) =>
    element("g", { style: `color: ${gifts[i].color}` }, [
      dot("cube-badge", point, BADGE_RADIUS),
      label("cube-number", point, String(gifts[i].number)),
    ]),
  );
}

// Draws the cube into an SVG element, replacing what was there. Each gift is
// { number, name, color, weighted: { t, c, u }, input: { t, c, u } }, where
// number is shown by the arrow's tip and color is any CSS colour.
export function drawCube(target, gifts, rotation) {
  const to2d = (point) => project(point, rotation);
  target.replaceChildren(
    ...drawFrame(to2d),
    ...gifts.map((gift) => drawGift(gift, to2d)),
    ...drawBadges(gifts, to2d),
  );
}

// Sets up an <svg> as a cube that can be rotated. Call the returned function
// with a list of gifts to show them; the rotation is kept between calls.
export function createCube(svg) {
  let gifts = [];
  let rotation = DEFAULT_ROTATION;
  let last = null; // The pointer's latest position while dragging.
  let turning = false;

  // The surface stays in place during a drag, while the scene is redrawn.
  const surface = element("rect", {
    x: -VIEW.x, y: -VIEW.y, width: 2 * VIEW.x, height: 2 * VIEW.y, fill: "transparent",
  });
  const scene = element("g", { "pointer-events": "none" });
  svg.setAttribute("viewBox", `${-VIEW.x} ${-VIEW.y} ${2 * VIEW.x} ${2 * VIEW.y}`);
  svg.replaceChildren(surface, scene);

  function turn(dx, dy) {
    rotation = rotate(rotation, dx, dy);
    drawCube(scene, gifts, rotation);
  }

  // On touch, "touch-action" in the CSS leaves vertical swipes to the page.
  svg.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    svg.setPointerCapture(event.pointerId);
    last = { x: event.clientX, y: event.clientY };
    turning = event.pointerType !== "touch";
  });
  svg.addEventListener("pointermove", (event) => {
    if (!last || !event.isPrimary) return;
    // A touch may turn out to be a scroll, so wait until it moves sideways.
    turning ||= Math.abs(event.clientX - last.x) >= TOUCH_SLOP;
    if (!turning) return;
    turn((event.clientX - last.x) * DRAG_SPEED, (event.clientY - last.y) * DRAG_SPEED);
    last = { x: event.clientX, y: event.clientY };
  });
  // Also fires when the browser takes over the gesture to scroll.
  svg.addEventListener("lostpointercapture", (event) => {
    if (event.isPrimary) last = null;
  });

  const keys = {
    ArrowLeft: [-KEY_STEP, 0],
    ArrowRight: [KEY_STEP, 0],
    ArrowUp: [0, -KEY_STEP],
    ArrowDown: [0, KEY_STEP],
  };
  svg.addEventListener("keydown", (event) => {
    const step = keys[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault(); // Don't scroll the page too.
    turn(...step);
  });

  return function showGifts(newGifts) {
    gifts = newGifts;
    svg.setAttribute("aria-label", describeGifts(gifts));
    drawCube(scene, gifts, rotation);
  };
}
