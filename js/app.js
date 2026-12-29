// UI entry point: fills the page in index.html, keeps the state and renders from it.
import { createCube } from "./cube.js";
import { describeHints } from "./hints.js";
import { scoreGift } from "./model.js";
import { SCALES, optionText } from "./scales.js";
import {
  MAX_GIFTS,
  MAX_NAME_LENGTH,
  addGift,
  findBest,
  giftName,
  parseK,
  parseName,
  removeGift,
} from "./state.js";
import { fromQuery, toQuery } from "./url.js";

const CONTEXT_FIELDS = ["o", "r"];
const HINT_ICONS = { t: "#icon-time", c: "#icon-cost", u: "#icon-thought" };

const state = fromQuery(location.search);
// The gifts whose cards are collapsed. Only a matter of view, so not in the link.
const collapsed = new WeakSet();

const kInput = document.getElementById("k");
const kError = document.getElementById("k-error");
const addButton = document.getElementById("add-gift");
const giftList = document.getElementById("gift-list");
const giftTemplate = document.getElementById("gift-template");
const hintIconTemplate = document.getElementById("hint-icon-template");
const hintScoresTemplate = document.getElementById("hint-scores-template");
const cubeGifts = document.getElementById("cube-gifts");
const scoreBar = document.getElementById("score-bar");
const copyButton = document.getElementById("copy-link");
const copyIcon = copyButton.querySelector("use");
const copyStatus = document.getElementById("copy-status");
const linkField = document.getElementById("link-field");
const linkInput = document.getElementById("link");
const announcement = document.getElementById("announcement");
const showInCube = createCube(document.getElementById("cube"));

const giftColor = (index) => `var(--gift-${index + 1})`;

// Fills a dropdown and keeps target[field] up to date.
function setUpSelect(select, field, target, onChange) {
  select.append(...SCALES[field].map((_, level) => new Option(optionText(field, level), level)));
  select.value = target[field];
  select.addEventListener("change", () => {
    target[field] = Number(select.value);
    onChange();
  });
}

function onKInput() {
  const k = parseK(kInput.value);
  if (k !== null) state.k = k;
  kInput.setAttribute("aria-invalid", String(k === null));
  kError.textContent =
    k === null ? `Enter a number greater than 0. Still using ${state.k}.` : "";
  announceScores(update());
}

// The mouth of a face: a frown at 0, straight at 5 and a smile at 10.
function mouthPath(score) {
  const bend = (score - 5) * 0.9;
  return `M7.5 ${15.5 - bend / 3}Q12 ${15.5 + bend} 16.5 ${15.5 - bend / 3}`;
}

// Lets the card's heading show and hide everything but the score.
function setUpToggle(card, gift, number) {
  const toggle = card.querySelector(".toggle");
  const details = card.querySelector(".gift-details");
  const raw = card.querySelector(".raw");
  const show = () => {
    details.hidden = collapsed.has(gift);
    raw.hidden = details.hidden;
    toggle.setAttribute("aria-expanded", String(!details.hidden));
  };
  details.id = `gift-${number}-details`;
  toggle.setAttribute("aria-controls", details.id);
  toggle.addEventListener("click", () => {
    if (!collapsed.delete(gift)) collapsed.add(gift);
    show();
  });
  show();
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

  setUpToggle(card, gift, number);

  const nameInput = card.querySelector("input");
  nameInput.id = `gift-${number}-name`;
  nameInput.parentElement.querySelector("label").htmlFor = nameInput.id;
  nameInput.maxLength = MAX_NAME_LENGTH;
  nameInput.value = gift.name;
  nameInput.addEventListener("input", () => {
    gift.name = parseName(nameInput.value);
    update();
  });

  for (const select of card.querySelectorAll("select")) {
    const { field } = select.dataset;
    select.id = `gift-${number}-${field}`;
    select.parentElement.querySelector("label").htmlFor = select.id;
    setUpSelect(select, field, gift, () => announceScores(update(), [index]));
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
      const name = document.createElement("span");
      name.className = "gift-name";
      item.append(name, " ", createBadge(index));
      return item;
    }),
  );
}

// One gift's result in the bar at the bottom. Takes the face from its card.
function createBarScore(index, score, isBest) {
  const item = document.createElement("div");
  item.className = "bar-score";
  item.classList.toggle("is-best", isBest);
  item.style.setProperty("--gift", giftColor(index));
  item.style.setProperty("--level", `${score * 10}%`);

  const title = document.createElement("span");
  title.className = "bar-title";
  const name = document.createElement("span");
  name.className = "gift-name";
  name.textContent = state.gifts[index].name || "Gift";
  title.append(name, createBadge(index), isBest ? "★" : "");

  const result = document.createElement("span");
  result.className = "bar-result";
  const value = document.createElement("strong");
  value.textContent = score.toFixed(1);
  const outOf = document.createElement("span");
  outOf.className = "bar-out-of";
  outOf.textContent = "/10";
  const face = giftList.children[index].querySelector(".face").cloneNode(true);
  result.append(face, value, outOf);

  const meter = document.createElement("span");
  meter.className = "bar-meter";
  item.append(title, result, meter);
  return item;
}

function createHint({ icon, text, from, to }) {
  const item = document.createElement("li");
  item.append(hintIconTemplate.content.cloneNode(true));
  item.querySelector("use").setAttribute("href", icon);
  const label = document.createElement("span");
  label.textContent = text;
  if (from) {
    const scores = hintScoresTemplate.content.cloneNode(true);
    scores.querySelector(".from").textContent = from;
    scores.querySelector(".to").textContent = to;
    label.append(": ", scores);
  }
  item.append(label);
  return item;
}

function createHints(input) {
  const hints = describeHints(input).map((hint) => ({ ...hint, icon: HINT_ICONS[hint.field] }));
  if (!hints.length) hints.push({ icon: "#icon-check", text: "Nothing to improve" });
  return hints.map(createHint);
}

// Shows the names, scores and hints. Returns the scores, with the indexes of the best
// gifts.
function renderResults() {
  const { o, r, k, gifts } = state;
  const results = gifts.map((gift) => scoreGift({ o, r, k, ...gift }));
  const best = findBest(results.map(({ normalised }) => normalised));

  results.forEach(({ G, normalised }, index) => {
    const card = giftList.children[index];
    for (const parent of [card, cubeGifts.children[index]]) {
      // The badge after it shows the number.
      parent.querySelector(".gift-name").textContent = gifts[index].name || "Gift";
    }
    card.querySelector(".score strong").textContent = normalised.toFixed(1);
    card.querySelector(".raw-value").textContent = G.toFixed(2);
    card.querySelector(".best").hidden = !best.includes(index);
    card.querySelector(".mouth").setAttribute("d", mouthPath(normalised));
    card.querySelector(".hints").replaceChildren(...createHints({ o, r, k, ...gifts[index] }));
  });
  scoreBar.replaceChildren(
    ...results.map(({ normalised }, index) =>
      createBarScore(index, normalised, best.includes(index)),
    ),
  );
  showInCube(
    results.map(({ T, C, U }, index) => ({
      number: index + 1,
      name: giftName(gifts[index], index),
      color: giftColor(index),
      weighted: { t: T, c: C, u: U },
      input: gifts[index],
    })),
  );
  return { scores: results.map(({ normalised }) => normalised), best };
}

// Called after every change: shows the scores and moves the link along.
function update() {
  hideCopyResult(); // It was about the previous link.
  updateAddressBar();
  return renderResults();
}

let addressBarRetry;

function updateAddressBar() {
  clearTimeout(addressBarRetry);
  try {
    // Only a query, so the browser keeps the page's path.
    history.replaceState(null, "", toQuery(state));
  } catch {
    // Some browsers refuse many updates in a short time, as when an arrow key
    // is held down in the k field.
    addressBarRetry = setTimeout(updateAddressBar, 5000);
  }
}

function hideCopyResult() {
  copyStatus.textContent = "";
  copyIcon.setAttribute("href", "#icon-link");
  linkField.hidden = true;
}

async function onCopy() {
  const link = new URL(toQuery(state), location.href).href;
  hideCopyResult();
  try {
    await navigator.clipboard.writeText(link); // No clipboard throws here too.
    copyStatus.textContent = "Copied";
    copyIcon.setAttribute("href", "#icon-check");
    announceAgain("Link copied");
  } catch {
    linkInput.value = link;
    linkField.hidden = false;
    linkInput.focus();
    linkInput.select();
  }
}

let announcementTimer;

function announce(text) {
  clearTimeout(announcementTimer);
  // Setting the same text again could make a screen reader repeat it.
  if (announcement.textContent !== text) announcement.textContent = text;
}

// Announces the text even if it was the last one announced. Screen readers only
// notice that if the status element is empty for a moment first.
function announceAgain(text) {
  announce("");
  announcementTimer = setTimeout(() => announce(text), 100);
}

// Tells screen readers the scores of the gifts that changed, not of the others.
function announceScores({ scores, best }, changed = [...scores.keys()]) {
  const nameAt = (index) => giftName(state.gifts[index], index);
  const texts = changed.map((index) => `${nameAt(index)}: ${scores[index].toFixed(1)} out of 10.`);
  if (best.length) {
    texts.push(`Highest: ${best.map(nameAt).join(" and ")}.`);
  }
  announce(texts.join(" "));
}

function onAdd() {
  state.gifts = addGift(state.gifts);
  renderGifts();
  announceScores(update(), [state.gifts.length - 1]);
  giftList.lastElementChild.querySelector("input").focus();
}

function onRemove(index) {
  const name = giftName(state.gifts[index], index);
  state.gifts = removeGift(state.gifts, index);
  renderGifts();
  update();
  announce(`${name} removed. Gifts left: ${state.gifts.length}.`);
  // The gift that took its place, or the last one. The heading rather than the
  // button, so that a second key press doesn't remove that gift too.
  const next = giftList.children[Math.min(index, state.gifts.length - 1)];
  next.querySelector("h3").focus();
}

for (const field of CONTEXT_FIELDS) {
  setUpSelect(document.getElementById(field), field, state, () => announceScores(update()));
}
kInput.value = state.k;
kInput.addEventListener("input", onKInput);
addButton.addEventListener("click", onAdd);
copyButton.addEventListener("click", onCopy);

renderGifts();
renderResults();
