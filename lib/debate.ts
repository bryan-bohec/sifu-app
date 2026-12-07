// Pure helpers for the debaters' replies.
import type { Stance } from "./types";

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
