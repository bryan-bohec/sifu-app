// Pure helpers for the post-debate quiz (shared by the API route, the pages and the tests).
import type { Quiz, QuizQuestion, QuizResult } from "./types";

export const QUIZ_LENGTH = 5;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** An option index given as a number or as digits; anything else (including blank) is NaN. */
const index = (v: unknown) =>
  typeof v === "number" ? v : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v.trim()) : Number.NaN;

/**
 * Cleans a model-written quiz: drops malformed questions (no prompt, fewer than two or
 * duplicate options, answer out of range), keeps only slide numbers that exist, and caps
 * the length. Question ids are renumbered q1, q2, ...
 */
export function normalizeQuiz(raw: unknown, validSlides: Set<number>, max = QUIZ_LENGTH): QuizQuestion[] {
  const list = raw && typeof raw === "object" && Array.isArray((raw as { questions?: unknown }).questions)
    ? ((raw as { questions: unknown[] }).questions)
    : [];
  const out: QuizQuestion[] = [];
  for (const item of list) {
    if (out.length >= max) break;
    if (!item || typeof item !== "object") continue;
    const q = item as Record<string, unknown>;
    const prompt = text(q.prompt);
    const options = Array.isArray(q.options) ? q.options.map(text).filter(Boolean) : [];
    const answer = index(q.answer);
    if (!prompt || options.length < 2 || options.length > 5) continue;
    if (new Set(options).size !== options.length) continue;
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) continue;
    out.push({
      id: `q${out.length + 1}`,
      prompt,
      options,
      answer,
      explain: text(q.explain),
      slides: (Array.isArray(q.slides) ? q.slides : []).map(Number).filter((n) => validSlides.has(n)),
      about: text(q.about) || undefined,
    });
  }
  return out;
}

/** Returns a copy with the options in random order and `answer` pointing at the same text. */
export function shuffleOptions(q: QuizQuestion, rand: () => number = Math.random): QuizQuestion {
  const order = q.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

export function quizScore(quiz: Quiz): { correct: number; answered: number; total: number } {
  let correct = 0;
  let answered = 0;
  quiz.questions.forEach((q, i) => {
    const a = quiz.answers[i];
    if (a === null || a === undefined) return;
    answered++;
    if (a === q.answer) correct++;
  });
  return { correct, answered, total: quiz.questions.length };
}

/** Index of the first question not answered yet, or -1 when every question is answered. */
export function firstUnanswered(quiz: Quiz): number {
  return quiz.questions.findIndex((_, i) => quiz.answers[i] === null || quiz.answers[i] === undefined);
}

/** What the quiz screen shows: a pinned question (or null for "the next open one") and the unchecked pick. */
export type QuizView = { viewing: number | null; picked: number | null };

/** The question on screen: the pinned one, else the first open one, else the last. */
export function currentIndex(quiz: Quiz, view: QuizView): number {
  const open = firstUnanswered(quiz);
  return view.viewing ?? (open === -1 ? quiz.questions.length - 1 : open);
}

/**
 * Records the pick for the question on screen and pins that question, so the student
 * sees whether they were right before moving on. No-op without a pick or if already answered.
 */
export function checkAnswer(quiz: Quiz, view: QuizView): { quiz: Quiz; view: QuizView } {
  const i = currentIndex(quiz, view);
  const done = quiz.answers[i] !== null && quiz.answers[i] !== undefined;
  if (view.picked === null || done) return { quiz, view };
  const answers = [...quiz.answers];
  answers[i] = view.picked;
  return { quiz: { ...quiz, answers }, view: { viewing: i, picked: null } };
}

/** One line per question for the feedback assessor; empty when there is no quiz. */
export function quizResults(quiz: Quiz | undefined): QuizResult[] {
  if (!quiz) return [];
  return quiz.questions.map((q, i) => {
    const a = quiz.answers[i];
    const chosen = a === null || a === undefined ? null : (q.options[a] ?? null);
    return { prompt: q.prompt, chosen, correct: q.options[q.answer], right: a === q.answer };
  });
}
