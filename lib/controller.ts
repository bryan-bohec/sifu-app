// Deterministic turn scheduling — no LLM decides navigation (DP3 report, "Deterministic controller").
import type { Speaker } from "./types";

export type Turn = { speaker: Extract<Speaker, "agentA" | "agentB" | "you">; round: 1 | 2 | 3 };

const turns = (round: 1 | 2 | 3, ...speakers: Turn["speaker"][]): Turn[] => speakers.map((speaker) => ({ speaker, round }));

/*
 * Round 1 opens with the argument the student wrote before the debate, so nobody types it twice.
 * In round 2 the student answers each challenge before the next one arrives.
 */
const TWO_OPPONENTS: Turn[] = [
  ...turns(1, "you", "agentA", "agentB"),
  ...turns(2, "you", "agentA", "you", "agentB", "you"),
  ...turns(3, "agentA", "agentB", "you"),
];
const ONE_OPPONENT: Turn[] = [
  ...turns(1, "you", "agentA"),
  ...turns(2, "you", "agentA", "you", "agentA", "you"),
  ...turns(3, "agentA", "you"),
];

/* The order used until December 2026, kept so a debate saved half-way can still be finished. */
const LEGACY_TWO: Turn[] = [
  ...turns(1, "agentA", "agentB", "you"),
  ...turns(2, "agentA", "you", "agentB", "you"),
  ...turns(3, "agentA", "agentB", "you"),
];
const LEGACY_ONE: Turn[] = [...turns(1, "agentA", "you"), ...turns(2, "agentA", "you", "agentA", "you"), ...turns(3, "agentA", "you")];

export const isLegacyDebate = (debate: { speaker: Speaker }[]) => debate.length > 0 && debate[0].speaker !== "you";

export function debateSchedule(opponents: number, legacy = false): Turn[] {
  if (legacy) return opponents >= 2 ? LEGACY_TWO : LEGACY_ONE;
  return opponents >= 2 ? TWO_OPPONENTS : ONE_OPPONENT;
}

export const ROUND_NAMES: Record<1 | 2 | 3, string> = {
  1: "Initial arguments",
  2: "Counterarguments",
  3: "Final arguments",
};

export type FollowupTurn = { kind: "question" | "answer" | "feedback"; q: 1 | 2 };

/** Facilitator asks, student answers, facilitator gives feedback — twice. */
export const FOLLOWUP_SCHEDULE: FollowupTurn[] = [
  { kind: "question", q: 1 },
  { kind: "answer", q: 1 },
  { kind: "feedback", q: 1 },
  { kind: "question", q: 2 },
  { kind: "answer", q: 2 },
  { kind: "feedback", q: 2 },
];

/** What the brainstorm walks through, one student message each. After the last, the agent sums up. */
export const BRAINSTORM_STEPS = ["Your claim", "Your evidence", "An objection"] as const;
export const MAX_BRAINSTORM_TURNS = 6;
export const MAX_STUDENT_CHARS = 1500;
