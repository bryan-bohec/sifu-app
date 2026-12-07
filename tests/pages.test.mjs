import { test } from "node:test";
import assert from "node:assert/strict";
import { furthest, isPast, pageOf, previousPage, progress, settle } from "../lib/flow.ts";

test("looking back at an earlier page never undoes progress", () => {
  assert.equal(furthest("quiz", "brainstorm"), "quiz");
  assert.equal(furthest("brainstorm", "position"), "position");
  assert.equal(furthest("done", "summary"), "done");
});

test("isPast tells a page whether the student has moved on from it", () => {
  assert.equal(isPast("followup", "debate"), true);
  assert.equal(isPast("debate", "debate"), false);
  assert.equal(isPast("position", "debate"), false);
});

test("every page but the first has a page to go back to", () => {
  const trail = [];
  for (let p = pageOf("/summary"); p; p = previousPage(p.route)) trail.push(p.route);
  assert.deepEqual(trail, ["/summary", "/quiz", "/followup", "/debate", "/position", "/brainstorm", "/topics"]);
  assert.equal(previousPage("/topics"), undefined);
  assert.equal(pageOf("/"), undefined);
});

test("the progress bar links only to steps the student has reached", () => {
  const p = progress("/debate", "followup");
  assert.deepEqual(p.map((s) => [s.label, s.state, s.href]), [
    ["Prepare", "done", "/topics"],
    ["Debate", "current", undefined],
    ["Quiz", "todo", undefined],
    ["Reflect", "todo", undefined],
  ]);
});

test("while looking back, the progress bar leads forward again", () => {
  const p = progress("/brainstorm", "summary");
  assert.deepEqual(p.map((s) => [s.label, s.state, s.href]), [
    ["Prepare", "current", undefined],
    ["Debate", "done", "/debate"],
    ["Quiz", "done", "/quiz"],
    ["Reflect", "open", "/summary"],
  ]);
});

// Regression: closing the tab while an agent was writing left an empty "typing" message for good.
test("settle drops messages that were still being written when the tab closed", () => {
  const m = (id, pending) => ({ id, speaker: "brainstorm", text: "", ...(pending ? { pending } : {}) });
  const s = settle({ brainstorm: [m("a"), m("b", true)], debate: [m("c", true)], followup: [m("d")] });
  const failed = settle({ brainstorm: [], debate: [m("ok"), { ...m("cut"), error: "network error" }], followup: [] });
  assert.deepEqual(failed.debate.map((x) => x.id), ["ok"], "a reply the reload cut off is asked for again");
  assert.deepEqual([s.brainstorm, s.debate, s.followup].map((l) => l.map((x) => x.id)), [["a"], [], ["d"]]);
});
