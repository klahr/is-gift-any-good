import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const indexUrl = new URL("../index.html", import.meta.url);
const html = readFileSync(indexUrl, "utf8");

// Every href and src, except external and data: URLs.
const localPaths = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)]
  .map((match) => match[1])
  .filter((path) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path));

test("index.html loads the stylesheet and the app module", () => {
  assert.ok(localPaths.includes("css/style.css"));
  assert.ok(localPaths.includes("js/app.js"));
});

test("local files in index.html exist and have relative paths", () => {
  for (const path of localPaths) {
    assert.ok(!path.startsWith("/"), `${path} must be relative`);
    assert.ok(existsSync(new URL(path, indexUrl)), `${path} must exist`);
  }
});

test("every icon that is used exists", () => {
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const used = [...(html + app).matchAll(/"#(icon-[a-z]+)"/g)].map((match) => match[1]);
  assert.ok(used.length > 0);
  for (const id of used) assert.ok(html.includes(`<symbol id="${id}"`), `${id} must exist`);
});

test("the theory section starts collapsed and explains every part of the score", () => {
  const [section] = html.match(/<details id="theory"[^]*?<\/details>/);
  assert.doesNotMatch(section, /^<details[^>]*\bopen\b/);
  // The formulas as plain text, without tags.
  const formulas = [...section.matchAll(/<math[^]*?<\/math>/g)].map((match) =>
    match[0].replace(/<[^>]+>/g, ""),
  );
  for (const start of ["M=0.5o+0.3r+0.02or", "Eu=", "C=", "T=", "U=", "G=", "Score="]) {
    assert.ok(formulas.some((formula) => formula.startsWith(start)), `${start} must be there`);
  }
});
