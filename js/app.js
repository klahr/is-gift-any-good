// UI entry point: fills the form in index.html, keeps the state and renders from it.
import { createCube } from "./cube.js";
import { scoreGift } from "./model.js";
import { SCALES } from "./scales.js";
import { createState, parseK } from "./state.js";

const CONTEXT_FIELDS = ["o", "r"];
const GIFT_FIELDS = ["t", "c", "u"];

const state = createState();

const kInput = document.getElementById("k");
const kError = document.getElementById("k-error");
const scoreOutput = document.getElementById("score");
const rawOutput = document.getElementById("raw");
const showInCube = createCube(document.getElementById("cube"));

// The select for field "o" has id "o", and so on.
function setUpSelect(field, target) {
  const select = document.getElementById(field);
  select.append(...SCALES[field].map((text, level) => new Option(`${level} – ${text}`, level)));
  select.addEventListener("change", () => {
    target[field] = Number(select.value);
    renderResult();
  });
}

function onKInput() {
  const k = parseK(kInput.value);
  if (k !== null) state.k = k;
  kInput.setAttribute("aria-invalid", String(k === null));
  kError.textContent =
    k === null ? `Enter a number greater than 0. Still using ${state.k}.` : "";
  renderResult();
}

function renderInputs() {
  for (const field of CONTEXT_FIELDS) document.getElementById(field).value = state[field];
  for (const field of GIFT_FIELDS) document.getElementById(field).value = state.gifts[0][field];
  kInput.value = state.k;
}

function renderResult() {
  const { o, r, k, gifts } = state;
  const { G, normalised, T, C, U } = scoreGift({ o, r, k, ...gifts[0] });
  scoreOutput.textContent = normalised.toFixed(1);
  rawOutput.textContent = G.toFixed(2);
  showInCube([
    { name: "Gift", color: "var(--color-accent)", weighted: { t: T, c: C, u: U }, input: gifts[0] },
  ]);
}

for (const field of CONTEXT_FIELDS) setUpSelect(field, state);
for (const field of GIFT_FIELDS) setUpSelect(field, state.gifts[0]);
kInput.addEventListener("input", onKInput);

renderInputs();
renderResult();
