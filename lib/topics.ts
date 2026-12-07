// Cleans and ranks the debate questions the analyzer proposes (pure helper).
import type { Importance, Topic } from "./types";

const RANK: Importance[] = ["core", "important", "side"];
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Drops questions without two sides, keeps only slide numbers that exist, and sorts the most
 * central first. Within a level the analyzer's own order stands.
 */
export function rankTopics(raw: unknown, valid: Set<number>): Topic[] {
  const slides = (v: unknown) => [...new Set((Array.isArray(v) ? v : []).map(Number).filter((n) => valid.has(n)))];
  const stamp = Date.now().toString(36);
  return (Array.isArray(raw) ? raw : [])
    .filter((t) => text(t?.question) && Array.isArray(t.positions) && t.positions.length >= 2)
    .map((t, i): Topic => ({
      id: `t${stamp}${i}`,
      question: text(t.question),
      why: text(t.why),
      idea: text(t.idea) || undefined,
      importance: RANK.includes(t.importance) ? t.importance : "important",
      slides: slides(t.slides),
      positions: t.positions.slice(0, 3).map((p: Record<string, unknown>) => ({
        name: String(p.name),
        summary: text(p.summary),
        slides: slides(p.slides),
      })),
    }))
    .sort((a, b) => RANK.indexOf(a.importance!) - RANK.indexOf(b.importance!));
}
