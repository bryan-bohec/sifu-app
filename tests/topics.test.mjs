import { test } from "node:test";
import assert from "node:assert/strict";
import { overviewSlides } from "../lib/retrieval.ts";
import { rankTopics } from "../lib/topics.ts";

const deck = (n, chars) => Array.from({ length: n }, (_, i) => ({ n: i + 1, text: `s${i + 1} `.padEnd(chars, "x") }));
const size = (slides) => slides.reduce((sum, s) => sum + s.text.length, 0);

// Regression: on a long deck the analyzer only ever read slides 1 to 40.
test("overviewSlides shows the analyzer every slide of a long deck", () => {
  const seen = overviewSlides(deck(120, 900), 60_000);
  assert.deepEqual(seen.map((s) => s.n), deck(120, 900).map((s) => s.n));
  assert.ok(size(seen) <= 60_000);
  assert.ok(size(seen) > 50_000, "and uses the room it has");
});

test("overviewSlides trims long slides before short ones", () => {
  const slides = [...deck(3, 5000), { n: 4, text: "Key idea" }];
  const seen = overviewSlides(slides, 3000);
  assert.equal(seen[3].text, "Key idea");
  assert.ok(size(seen) <= 3000);
});

test("overviewSlides leaves a deck that fits alone", () => {
  const d = deck(30, 600);
  assert.equal(overviewSlides(d, 60_000), d);
});

const two = [{ name: "A", summary: "a", slides: [1] }, { name: "B", summary: "b", slides: [99] }];
const topic = (question, over = {}) => ({ question, why: "w", slides: [1, 2], positions: two, ...over });
const VALID = new Set([1, 2, 3]);

test("rankTopics puts the most central question first and keeps the model's order otherwise", () => {
  const t = rankTopics([topic("Detail?", { importance: "side" }), topic("Second?"), topic("Core?", { importance: "core", idea: " Main idea " }), topic("Third?", { importance: "nonsense" })], VALID);
  assert.deepEqual(t.map((x) => x.question), ["Core?", "Second?", "Third?", "Detail?"]);
  assert.deepEqual(t.map((x) => x.importance), ["core", "important", "important", "side"]);
  assert.equal(t[0].idea, "Main idea");
});

test("rankTopics drops unusable questions and slides that don't exist", () => {
  const t = rankTopics([topic(""), topic("One side?", { positions: [two[0]] }), topic("Ok?", { slides: [2, 2, 99, "3"], positions: [...two, ...two] }), null], VALID);
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].slides, [2, 3]);
  assert.equal(t[0].positions.length, 3);
  assert.deepEqual(t[0].positions[1].slides, []);
});

test("rankTopics gives every question its own id, and survives a bad reply", () => {
  assert.equal(new Set(rankTopics([topic("A?"), topic("B?")], VALID).map((t) => t.id)).size, 2);
  assert.deepEqual(rankTopics(undefined, VALID), []);
});
