// Pure helpers for what is said in the debate: the student's opening and the debaters' replies.
import type { Draft, Stance } from "./types";

/** Longest a debater's turn should run; the prompt asks for it and the token cap backs it up. */
export const DEBATE_WORDS = 45;
export const DEBATE_MAX_TOKENS = 160;

const TAGS = ["[AGREE]", "[PARTLY]", "[CHALLENGE]"];
const TAG = /^\s*\**\[(agree|partly|challenge)\]\**:?\s*/i;

/**
 * Splits the leading [AGREE], [PARTLY] or [CHALLENGE] tag off a debater's reply.
 * Returns no text while the tag itself is still streaming in, so it never flashes on screen.
 */
export function splitStance(raw: string): { stance?: Stance; text: string } {
  const m = raw.match(TAG);
  if (m) return { stance: m[1].toLowerCase() as Stance, text: raw.slice(m[0].length) };
  const head = raw.trimStart().toUpperCase();
  if (head && TAGS.some((t) => t.startsWith(head))) return { text: "" };
  return { text: raw };
}

/** A reply that hit the token cap mid-sentence is cut back to its last full sentence. */
export function endCleanly(raw: string): string {
  const text = raw.trim();
  if (!text || /[.!?…)\]"”’*]$/.test(text)) return text;
  const ends = [...text.matchAll(/[.!?…]["”’)]*(?:\s*\[[^\]]*\])*(?=\s)/g)];
  const last = ends.at(-1);
  return last ? text.slice(0, last.index + last[0].length) : `${text}…`;
}

/* ---------- The student's opening, drafted from the brainstorm ---------- */
export const MAX_OPENING = 600;
export const MIN_OPENING = 20;

const text = (v: unknown) => (typeof v === "string" && v.trim().toLowerCase() !== "null" ? v.trim() : "");

/** Cleans the model's draft. `from` is how many student messages it was built from. */
export function normalizeDraft(raw: unknown, sides: string[], from: number): Draft {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const side = text(r.side).toLowerCase();
  const opening = text(r.opening);
  return {
    side: sides.find((s) => s.toLowerCase() === side),
    text: opening.length > MAX_OPENING ? endCleanly(opening.slice(0, MAX_OPENING - 1)) : opening,
    tip: text(r.tip).slice(0, 200) || undefined,
    from,
  };
}
