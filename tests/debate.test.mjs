import { test } from "node:test";
import assert from "node:assert/strict";
import { endCleanly, splitStance } from "../lib/debate.ts";

test("splitStance takes the leading tag off a debater's reply", () => {
  assert.deepEqual(splitStance("[PARTLY] You're right about friendship."), { stance: "partly", text: "You're right about friendship." });
  assert.deepEqual(splitStance("  **[agree]**: Fair point."), { stance: "agree", text: "Fair point." });
  assert.deepEqual(splitStance("[CHALLENGE]\nBut why?"), { stance: "challenge", text: "But why?" });
});

test("splitStance leaves a reply without a tag alone", () => {
  assert.deepEqual(splitStance("Virtue needs practice [Slide 3]."), { text: "Virtue needs practice [Slide 3]." });
  assert.deepEqual(splitStance("[Slide 3] says otherwise."), { text: "[Slide 3] says otherwise." });
  assert.deepEqual(splitStance(""), { text: "" });
});

test("splitStance shows nothing while the tag is still streaming in", () => {
  for (const partial of ["[", "[PA", "[PARTLY", " [chall"]) assert.deepEqual(splitStance(partial), { text: "" }, partial);
  assert.equal(splitStance("[Sl").text, "[Sl");
});

test("endCleanly keeps a finished reply", () => {
  for (const t of ["Why?", "It holds [Slide 4].", "It holds. [Slide 4]", 'He calls it "calm."', "Yes!"]) assert.equal(endCleanly(t), t);
});

test("endCleanly cuts a reply that ran out of room back to its last full sentence", () => {
  assert.equal(endCleanly("Virtue needs practice [Slide 3]. It also asks for"), "Virtue needs practice [Slide 3].");
  assert.equal(endCleanly("Is calm enough? Aristotle scores it 3.5 out"), "Is calm enough?");
  assert.equal(endCleanly("One point. [Slide 4] Then the"), "One point. [Slide 4]");
});

test("endCleanly marks a single cut-off sentence", () => {
  assert.equal(endCleanly("A life without any"), "A life without any…");
  assert.equal(endCleanly(""), "");
});
