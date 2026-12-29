// UI entry point: fills the page in index.html, keeps the state and renders from it.
import { createCube } from "./cube.js";
import { scoreGift } from "./model.js";
import { SCALES } from "./scales.js";
import { MAX_GIFTS, addGift, createState, findBest, parseK, removeGift } from "./state.js";

const CONTEXT_FIELDS = ["o", "r"];

const state = createState();

const kInput = document.getElementById("k");
const kError = document.getElementById("k-error");
const addButton = document.getElementById("add-gift");
const giftList = document.getElementById("gift-list");
const giftTemplate = document.getElementById("gift-template");
const cubeGifts = document.getElementById("cube-gifts");
const scoreBar = document.getElementById("score-bar");
const announcement = document.getElementById("announcement");
const showInCube = createCube(document.getElementById("cube"));

const giftColor = (index) => `var(--gift-${index + 1})`;

// Fills a dropdown and keeps target[field] and the example below it up to date.
function setUpSelect(select, field, target, onChange) {
  const example = select.parentElement.querySelector(".example");
  const showExample = () => {
    example.textContent = SCALES[field][target[field]];
  };
  select.append(...SCALES[field].map((text, level) => new Option(`${level} – ${text}`, level)));
  select.value = target[field];
  showExample();
  select.addEventListener("change", () => {
    target[field] = Number(select.value);
    showExample();
    onChange();
  });
}

function onKInput() {
  const k = parseK(kInput.value);
  if (k !== null) state.k = k;
  kInput.setAttribute("aria-invalid", String(k === null));
  kError.textContent =
    k === null ? `Enter a number greater than 0. Still using ${state.k}.` : "";
  announceScores(renderResults());
}

function createGiftCard(gift, index) {
  const number = index + 1;
  const card = giftTemplate.content.cloneNode(true).firstElementChild;
  card.style.setProperty("--gift", giftColor(index));
  for (const node of card.querySelectorAll("[data-number]")) node.textContent = number;

  const heading = card.querySelector("h3");
  heading.id = `gift-${number}`;
  card.setAttribute("aria-labelledby", heading.id);

  const removeButton = card.querySelector(".remove");
  removeButton.hidden = state.gifts.length === 1;
  removeButton.addEventListener("click", () => onRemove(index));

  for (const select of card.querySelectorAll("select")) {
    const { field } = select.dataset;
    select.id = `gift-${number}-${field}`;
    select.parentElement.querySelector("label").htmlFor = select.id;
    setUpSelect(select, field, gift, () => announceScores(renderResults(), [index]));
  }
  return card;
}

function createBadge(index) {
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.style.setProperty("--gift", giftColor(index));
  badge.textContent = index + 1;
  return badge;
}

// Rebuilds everything there is one of per gift. Only needed when a gift is
// added or removed.
function renderGifts() {
  giftList.replaceChildren(...state.gifts.map(createGiftCard));
  addButton.disabled = state.gifts.length >= MAX_GIFTS;
  cubeGifts.replaceChildren(
    ...state.gifts.map((_, index) => {
      const item = document.createElement("li");
      item.append("Gift ", createBadge(index));
      return item;
    }),
  );
}

// Shows the scores and returns them, with the indexes of the best gifts.
function renderResults() {
  const { o, r, k, gifts } = state;
  const results = gifts.map((gift) => scoreGift({ o, r, k, ...gift }));
  const best = findBest(results.map(({ normalised }) => normalised));

  results.forEach(({ G, normalised }, index) => {
    const card = giftList.children[index];
    card.querySelector(".score strong").textContent = normalised.toFixed(1);
    card.querySelector(".raw span").textContent = G.toFixed(2);
    card.querySelector(".best").textContent = best.includes(index) ? "★ Highest score" : "";
  });
  scoreBar.replaceChildren(
    ...results.map(({ normalised }, index) => {
      const item = document.createElement("span");
      const score = document.createElement("strong");
      score.textContent = normalised.toFixed(1);
      item.append(createBadge(index), score, best.includes(index) ? "★" : "");
      return item;
    }),
  );
  showInCube(
    results.map(({ T, C, U }, index) => ({
      number: index + 1,
      name: `Gift ${index + 1}`,
      color: giftColor(index),
      weighted: { t: T, c: C, u: U },
      input: gifts[index],
    })),
  );
  return { scores: results.map(({ normalised }) => normalised), best };
}

function announce(text) {
  // Setting the same text again could make a screen reader repeat it.
  if (announcement.textContent !== text) announcement.textContent = text;
}

// Tells screen readers the scores of the gifts that changed, not of the others.
function announceScores({ scores, best }, changed = [...scores.keys()]) {
  const texts = changed.map((index) => `Gift ${index + 1}: ${scores[index].toFixed(1)} out of 10.`);
  if (best.length) {
    texts.push(`Highest: ${best.map((index) => `gift ${index + 1}`).join(" and ")}.`);
  }
  announce(texts.join(" "));
}

function onAdd() {
  state.gifts = addGift(state.gifts);
  renderGifts();
  announceScores(renderResults(), [state.gifts.length - 1]);
  giftList.lastElementChild.querySelector("select").focus();
}

function onRemove(index) {
  state.gifts = removeGift(state.gifts, index);
  renderGifts();
  renderResults();
  announce(`Gift ${index + 1} removed. Gifts left: ${state.gifts.length}.`);
  // The gift that took its place, or the last one. The heading rather than the
  // button, so that a second key press doesn't remove that gift too.
  const next = giftList.children[Math.min(index, state.gifts.length - 1)];
  next.querySelector("h3").focus();
}

for (const field of CONTEXT_FIELDS) {
  setUpSelect(document.getElementById(field), field, state, () => announceScores(renderResults()));
}
kInput.value = state.k;
kInput.addEventListener("input", onKInput);
addButton.addEventListener("click", onAdd);

renderGifts();
renderResults();
