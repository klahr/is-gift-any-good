// Example texts for the 0–10 scales. The index in each list is the level.
// Level 0 says what zero means. The others are examples, shown after "e.g.", so
// they start in lower case. Keep them short, so they fit in a dropdown on a phone.
// o 2, o 10, r 1 and r 10 are fixed by BRIEF.md.
export const SCALES = {
  // Occasion: how big it is.
  o: [
    "No occasion",
    "coffee catch-up",
    "everyday dinner",
    "dinner party",
    "housewarming",
    "birthday",
    "Christmas",
    "graduation",
    "50th birthday",
    "birth of a child",
    "wedding",
  ],
  // Relationship: how deep it is.
  r: [
    "Stranger",
    "new colleague",
    "nice neighbour",
    "friend's friend",
    "close colleague",
    "gym buddy",
    "good friend",
    "childhood friend",
    "grandparent",
    "parent or child",
    "life partner or best friend",
  ],
  // Time: how much of it the giver put in.
  t: [
    "No time",
    "1 min at checkout",
    "10 min online",
    "30 min in a shop",
    "2 hours in shops",
    "afternoon baking",
    "full day of cooking",
    "weekend of DIY",
    "week of knitting",
    "month of sewing",
    "months of carving",
  ],
  // Cost: relative to the giver's means, so no currency amounts.
  c: [
    "Free",
    "pocket change",
    "coffee out",
    "casual lunch",
    "nice dinner out",
    "a day's pay",
    "a few days' pay",
    "a week's pay",
    "a month's pay",
    "a year of saving",
    "all your savings",
  ],
  // Thought: how much care is behind the gift.
  u: [
    "No thought",
    "generic gift card",
    "box of chocolates",
    "mug for a cat lover",
    "book in their genre",
    "their favourite tea",
    "gap in a collection",
    "wish they let slip",
    "fix for a daily snag",
    "album of your trip",
    "song about them",
  ],
};

// The levels of o and r as they read after "this is a lot for". Keep them in
// step with SCALES.
export const OCCASION_PHRASES = [
  "no special occasion",
  "a coffee catch-up",
  "an everyday dinner",
  "a dinner party",
  "a housewarming",
  "a birthday",
  "Christmas",
  "a graduation",
  "a 50th birthday",
  "the birth of a child",
  "a wedding",
];
export const RELATIONSHIP_PHRASES = [
  "a stranger",
  "a new colleague",
  "a nice neighbour",
  "a friend's friend",
  "a close colleague",
  "a gym buddy",
  "a good friend",
  "a childhood friend",
  "a grandparent",
  "a parent or child",
  "a life partner or best friend",
];

// The text of a dropdown option, like "5 – e.g. birthday".
export function optionText(field, level) {
  return `${level} – ${level === 0 ? "" : "e.g. "}${SCALES[field][level]}`;
}
