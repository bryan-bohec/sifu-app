"use client";

import type { AgentRequest } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Rejects like an aborted fetch, so callers handle both streams the same way. */
function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("The reply was cancelled.", "AbortError");
}

/** Plays a scripted message as if it were streamed (demo mode). */
export async function streamScripted(text: string, onDelta: (full: string) => void, signal?: AbortSignal) {
  await sleep(700);
  const words = text.split(/(\s+)/);
  let out = "";
  for (let i = 0; i < words.length; i++) {
    throwIfAborted(signal);
    out += words[i];
    if (i % 4 === 0) {
      onDelta(out);
      await sleep(30);
    }
  }
  onDelta(out);
  return out;
}

/** Calls /api/agent and reports the accumulated text as it streams in. */
export async function streamAgent(req: AgentRequest, onDelta: (full: string) => void, signal?: AbortSignal) {
  const res = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal,
  });
  if (!res.ok || !res.body) throw new Error((await res.text().catch(() => "")) || `Agent error ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let out = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    out += dec.decode(value, { stream: true });
    onDelta(out);
  }
  if (!out.trim()) throw new Error("The agent returned an empty reply.");
  return out.trim();
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || `Request failed (${res.status})`);
  return j as T;
}
