// Run with `npm test` (Node 22.18+ strips TypeScript types on import).
import { test } from "node:test";
import assert from "node:assert/strict";
import { streamScripted } from "../lib/client.ts";

const TEXT = "one two three four five six seven eight nine ten";

test("streamScripted resolves with the full text", async () => {
  const seen = [];
  const out = await streamScripted(TEXT, (t) => seen.push(t));
  assert.equal(out, TEXT);
  assert.equal(seen.at(-1), TEXT);
});

// Regression: a scripted reply that was cancelled used to resolve quietly, so the
// agent runner left an empty "typing" message on screen forever (demo mode).
test("streamScripted rejects with AbortError when aborted mid-stream", async () => {
  const ac = new AbortController();
  const run = streamScripted(TEXT, () => ac.abort(), ac.signal);
  await assert.rejects(run, { name: "AbortError" });
});

test("streamScripted rejects with AbortError when aborted before it starts", async () => {
  const ac = new AbortController();
  const run = streamScripted(TEXT, () => {}, ac.signal);
  ac.abort();
  await assert.rejects(run, { name: "AbortError" });
});
