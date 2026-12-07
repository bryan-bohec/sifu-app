"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { newId, useSession } from "./session";
import { streamAgent, streamScripted } from "./client";
import { endCleanly, splitStance } from "./debate";
import type { AgentRequest, Msg, Session, Speaker } from "./types";

type ListKey = "brainstorm" | "debate" | "followup";

/**
 * Runs one agent turn: appends a pending message, streams text into it, and on
 * success applies `after` (e.g. advancing the turn pointer). On failure the
 * message keeps an error so the page can offer Retry.
 */
export function useAgentRunner(key: ListKey) {
  const { update } = useSession();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const setMsg = useCallback(
    (id: string, patch: Partial<Msg>) =>
      update((s) => ({ ...s, [key]: s[key].map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
    [key, update],
  );

  const run = useCallback(
    async (opts: {
      speaker: Speaker;
      round?: number;
      request: AgentRequest | null; // null => demo
      demoText?: string;
      after?: (s: Session) => Session;
    }) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      const id = newId();
      const ac = new AbortController();
      abortRef.current = ac;
      update((s) => ({
        ...s,
        [key]: [...s[key], { id, speaker: opts.speaker, round: opts.round, text: "", pending: true }],
      }));

      const debater = opts.speaker === "agentA" || opts.speaker === "agentB";
      let last = 0;
      const onDelta = (full: string) => {
        const now = Date.now();
        if (now - last > 50) {
          last = now;
          setMsg(id, debater ? splitStance(full) : { text: full });
        }
      };

      // Navigated away (or React re-mounted) mid-stream: drop the half message so
      // the page schedules the turn again instead of showing an empty bubble.
      const drop = () => update((s) => ({ ...s, [key]: s[key].filter((m) => m.id !== id) }));

      try {
        const raw = opts.request
          ? await streamAgent(opts.request, onDelta, ac.signal)
          : await streamScripted(opts.demoText ?? "", onDelta, ac.signal);
        if (ac.signal.aborted) return drop();
        const { stance, text } = debater ? splitStance(raw) : { stance: undefined, text: raw };
        if (!text.trim()) throw new Error("The agent returned an empty reply.");
        const done = { text: debater ? endCleanly(text) : text, stance, pending: false };
        update((s) => {
          const next = { ...s, [key]: s[key].map((m) => (m.id === id ? { ...m, ...done } : m)) };
          return opts.after ? opts.after(next) : next;
        });
      } catch (e) {
        if (ac.signal.aborted) return drop();
        setMsg(id, { pending: false, error: e instanceof Error ? e.message.slice(0, 200) : "Unknown error" });
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [key, setMsg, update],
  );

  /** Remove a failed message; the page's effect will schedule the turn again. */
  const retry = useCallback(
    (id: string) => update((s) => ({ ...s, [key]: s[key].filter((m) => m.id !== id) })),
    [key, update],
  );

  return { run, retry, busy, busyRef };
}

/** Redirects home when the session is missing what this page needs. */
export function useGuard(ok: (s: Session) => boolean) {
  const { ready, session } = useSession();
  const router = useRouter();
  const allowed = !!session && ok(session);
  useEffect(() => {
    if (ready && !allowed) router.replace("/");
  }, [ready, allowed, router]);
  return ready && allowed ? session! : null;
}

/** Strip UI-only fields before sending a transcript to the server. */
export const clean = (msgs: Msg[]) =>
  msgs.filter((m) => !m.pending && !m.error && m.text).map(({ speaker, text, round }) => ({ speaker, text, round }));
