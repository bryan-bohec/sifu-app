// Deterministic turn scheduling — no LLM decides navigation (DP3 report, "Deterministic controller").
import type { Speaker } from "./types";

export type Turn = { speaker: Extract<Speaker, "agentA" | "agentB" | "you">; round: 1 | 2 | 3 };

/** Two opponents. Round 1: A → B → you. Round 2: A → you → B → you. Round 3: A → B → you. */
export const DEBATE_SCHEDULE_3: Turn[] = [
  { speaker: "agentA", round: 1 },
  { speaker: "agentB", round: 1 },
  { speaker: "you", round: 1 },
  { speaker: "agentA", round: 2 },
  { speaker: "you", round: 2 },
  { speaker: "agentB", round: 2 },
  { speaker: "you", round: 2 },
  { speaker: "agentA", round: 3 },
  { speaker: "agentB", round: 3 },
  { speaker: "you", round: 3 },
];

/** One opponent (two-sided question). Round 1: A → you. Round 2: A → you → A → you. Round 3: A → you. */
export const DEBATE_SCHEDULE_2: Turn[] = [
  { speaker: "agentA", round: 1 },
  { speaker: "you", round: 1 },
  { speaker: "agentA", round: 2 },
  { speaker: "you", round: 2 },
  { speaker: "agentA", round: 2 },
  { speaker: "you", round: 2 },
  { speaker: "agentA", round: 3 },
  { speaker: "you", round: 3 },
];

export const debateSchedule = (opponents: number): Turn[] =>
  opponents >= 2 ? DEBATE_SCHEDULE_3 : DEBATE_SCHEDULE_2;

/** Human-readable turn order per round, for the round stepper. */
export function turnOrder(opponents: number, round: 1 | 2 | 3): string {
  return debateSchedule(opponents)
    .filter((t) => t.round === round)
    .map((t) => (t.speaker === "you" ? "You" : t.speaker === "agentA" ? "A" : "B"))
    .join(" → ");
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

export const MAX_BRAINSTORM_TURNS = 12;
export const MAX_STUDENT_CHARS = 1500;
