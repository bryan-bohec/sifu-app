import { test } from "node:test";
import assert from "node:assert/strict";
import { debateSchedule, isLegacyDebate } from "../lib/controller.ts";
import { DEMO_DEBATE, DEMO_OPENING, DEMO_SUMMARY } from "../lib/demo.ts";
import { DEBATE_WORDS, MAX_OPENING, normalizeDraft, splitStance } from "../lib/debate.ts";

const who = (s) => s.map((t) => t.speaker);

for (const opponents of [1, 2]) {
  test(`the debate against ${opponents} opens with the student's argument and gives them the last word`, () => {
    const s = debateSchedule(opponents);
    assert.deepEqual(s[0], { speaker: "you", round: 1 });
    assert.deepEqual(s.at(-1), { speaker: "you", round: 3 });
    assert.equal(s.filter((t) => t.speaker === "you" && t.round === 1).length, 1, "no second opening to type");
    assert.deepEqual([...new Set(s.map((t) => t.round))], [1, 2, 3]);
  });

  test(`against ${opponents}, the student answers every challenge before the next one`, () => {
    const round2 = debateSchedule(opponents).filter((t) => t.round === 2);
    round2.forEach((t, i) => {
      if (t.speaker !== "you") assert.equal(round2[i + 1]?.speaker, "you");
    });
  });
}

test("at most two debaters speak in a row", () => {
  assert.doesNotMatch(who(debateSchedule(2)).map((w) => (w === "you" ? "y" : "a")).join(""), /aaa/);
});

test("a debate saved before the opening change keeps its old turn order", () => {
  assert.equal(isLegacyDebate([{ speaker: "agentA" }]), true);
  assert.equal(isLegacyDebate([{ speaker: "you" }, { speaker: "agentA" }]), false);
  assert.equal(isLegacyDebate([]), false);
  assert.equal(debateSchedule(2, true)[0].speaker, "agentA");
});

test("the demo script fits the turn order, and its feedback quotes what the student said", () => {
  const s = debateSchedule(2);
  assert.equal(DEMO_DEBATE.length, s.length);
  assert.equal(DEMO_DEBATE[0], DEMO_OPENING);
  const said = DEMO_DEBATE.filter((_, i) => s[i].speaker === "you").join("\n");
  for (const p of DEMO_SUMMARY.strong) assert.ok(said.includes(p.quote), p.quote);
  s.forEach((t, i) => {
    if (t.speaker === "you") return;
    const words = splitStance(DEMO_DEBATE[i]).text.split(/\s+/).length;
    assert.ok(words <= DEBATE_WORDS, `turn ${i} has ${words} words`);
  });
});

const SIDES = ["Aristotle", "Epicurus"];

test("normalizeDraft keeps a side only when it is one of the choices", () => {
  assert.equal(normalizeDraft({ side: "epicurus", opening: "I think so." }, SIDES, 2).side, "Epicurus");
  assert.equal(normalizeDraft({ side: "Plato", opening: "I think so." }, SIDES, 2).side, undefined);
});

test("normalizeDraft survives a bad reply and remembers which discussion it came from", () => {
  assert.deepEqual(normalizeDraft(null, SIDES, 3), { side: undefined, text: "", tip: undefined, from: 3 });
  assert.deepEqual(normalizeDraft({ opening: 5, tip: "null" }, SIDES, 1), { side: undefined, text: "", tip: undefined, from: 1 });
});

test("normalizeDraft trims an opening that is too long to a full sentence", () => {
  const d = normalizeDraft({ opening: "This is one sentence. ".repeat(60) }, SIDES, 1);
  assert.ok(d.text.length <= MAX_OPENING);
  assert.ok(d.text.endsWith("sentence."));
});
