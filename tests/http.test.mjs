import { test } from "node:test";
import assert from "node:assert/strict";
import { readJSON } from "../lib/http.ts";

const post = (body) => new Request("http://localhost/api/agent", { method: "POST", body });

// Regression: a request cut off when the student left a page mid-turn reached the
// server empty, and the route crashed with "Unexpected end of JSON input".
test("readJSON returns null for an empty body", async () => {
  assert.equal(await readJSON(post("")), null);
});

test("readJSON returns null for a body cut off mid-JSON", async () => {
  assert.equal(await readJSON(post('{"role":"facilitatorQuestion","ctx":')), null);
});

test("readJSON returns the parsed body when it is valid", async () => {
  assert.deepEqual(await readJSON(post('{"role":"brainstorm"}')), { role: "brainstorm" });
});
