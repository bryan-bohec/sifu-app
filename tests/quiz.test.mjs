import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswer, currentIndex, firstUnanswered, normalizeQuiz, quizResults, quizScore, shuffleOptions } from "../lib/quiz.ts";
import { DEMO_MATERIAL, DEMO_QUIZ } from "../lib/demo.ts";

const SLIDES = new Set([1, 2, 3, 4, 5]);
const good = (over = {}) => ({
  prompt: "What is ataraxia?",
  options: ["Tranquility", "Virtue", "Ritual", "Fame"],
  answer: 0,
  explain: "Tranquility [Slide 5].",
  slides: [5],
  about: "Epicurus",
  ...over,
});

test("normalizeQuiz keeps well-formed questions and numbers them", () => {
  const qs = normalizeQuiz({ questions: [good(), good({ prompt: "Second?" })] }, SLIDES);
  assert.equal(qs.length, 2);
  assert.deepEqual(
    qs.map((q) => q.id),
    ["q1", "q2"],
  );
  assert.equal(qs[0].about, "Epicurus");
});

test("normalizeQuiz drops malformed questions", () => {
  const qs = normalizeQuiz(
    {
      questions: [
        good({ answer: 4 }), // answer out of range
        good({ answer: -1 }),
        good({ answer: "x" }),
        good({ prompt: "  " }), // no prompt
        good({ options: ["Only one"] }), // too few options
        good({ options: ["Same", "Same", "Other"] }), // duplicate options
        "not an object",
        null,
        good({ prompt: "Kept" }),
      ],
    },
    SLIDES,
  );
  assert.deepEqual(
    qs.map((q) => q.prompt),
    ["Kept"],
  );
});

test("normalizeQuiz accepts an answer index written as text, but never a blank one", () => {
  const qs = normalizeQuiz(
    { questions: [good({ prompt: "Text index", answer: "2" }), good({ answer: "" }), good({ answer: null }), good({ answer: undefined })] },
    SLIDES,
  );
  assert.deepEqual(
    qs.map((q) => [q.prompt, q.answer]),
    [["Text index", 2]],
  );
});

test("normalizeQuiz keeps only slide numbers that exist", () => {
  const [q] = normalizeQuiz({ questions: [good({ slides: [5, 99, "3", "x"] })] }, SLIDES);
  assert.deepEqual(q.slides, [5, 3]);
});

test("normalizeQuiz caps the number of questions", () => {
  const many = Array.from({ length: 9 }, (_, i) => good({ prompt: `Q${i}` }));
  assert.equal(normalizeQuiz({ questions: many }, SLIDES, 5).length, 5);
});

test("normalizeQuiz returns nothing for a reply without questions", () => {
  assert.deepEqual(normalizeQuiz({}, SLIDES), []);
  assert.deepEqual(normalizeQuiz(null, SLIDES), []);
});

test("shuffleOptions keeps the correct answer attached to its text", () => {
  const q = { ...good(), id: "q1", answer: 2 };
  // A fixed "random" sequence so the test is repeatable; it moves the answer to index 0.
  const seq = [0.9, 0.1, 0.5];
  let i = 0;
  const s = shuffleOptions(q, () => seq[i++ % seq.length]);
  assert.equal(s.options[s.answer], "Ritual");
  assert.deepEqual([...s.options].sort(), [...q.options].sort());
  assert.deepEqual(q.options, ["Tranquility", "Virtue", "Ritual", "Fame"], "input is not mutated");
});

test("quizScore counts correct and answered questions", () => {
  const qs = normalizeQuiz({ questions: [good(), good({ answer: 1 }), good()] }, SLIDES);
  assert.deepEqual(quizScore({ questions: qs, answers: [0, 0, null] }), { correct: 1, answered: 2, total: 3 });
});

test("firstUnanswered finds the next open question, or -1", () => {
  const qs = normalizeQuiz({ questions: [good(), good(), good()] }, SLIDES);
  assert.equal(firstUnanswered({ questions: qs, answers: [0, null, null] }), 1);
  assert.equal(firstUnanswered({ questions: qs, answers: [0, 1, 2] }), -1);
});

test("quizResults describes each answer for the feedback assessor", () => {
  const qs = normalizeQuiz({ questions: [good(), good()] }, SLIDES);
  assert.deepEqual(quizResults({ questions: qs, answers: [0, null] }), [
    { prompt: "What is ataraxia?", chosen: "Tranquility", correct: "Tranquility", right: true },
    { prompt: "What is ataraxia?", chosen: null, correct: "Tranquility", right: false },
  ]);
  assert.deepEqual(quizResults(undefined), []);
});

test("the demo quiz passes the same checks as a model-written quiz", () => {
  const slides = new Set(DEMO_MATERIAL.slides.map((s) => s.n));
  const qs = normalizeQuiz({ questions: DEMO_QUIZ }, slides);
  assert.equal(qs.length, 5);
  assert.deepEqual(
    qs.map((q) => q.answer),
    DEMO_QUIZ.map((q) => q.answer),
  );
  assert.ok(new Set(qs.map((q) => q.answer)).size > 1, "the correct option is not always in the same place");
});

// Regression: checking an answer used to jump straight to the next question, so the
// student never saw whether they were right or why.
test("checkAnswer records the pick and keeps that question on screen", () => {
  const qs = normalizeQuiz({ questions: [good(), good({ answer: 2 }), good()] }, SLIDES);
  const quiz = { questions: qs, answers: [0, null, null] };
  const view = { viewing: null, picked: 3 };
  assert.equal(currentIndex(quiz, view), 1);
  const r = checkAnswer(quiz, view);
  assert.deepEqual(r.quiz.answers, [0, 3, null]);
  assert.equal(currentIndex(r.quiz, r.view), 1, "still on question 2, now showing its answer");
  assert.equal(r.view.picked, null, "the pick does not carry over to the next question");
  assert.deepEqual(quiz.answers, [0, null, null], "input is not mutated");
});

test("checkAnswer does nothing without a pick or on an answered question", () => {
  const qs = normalizeQuiz({ questions: [good(), good()] }, SLIDES);
  const quiz = { questions: qs, answers: [1, null] };
  assert.equal(checkAnswer(quiz, { viewing: null, picked: null }).quiz, quiz);
  assert.equal(checkAnswer(quiz, { viewing: 0, picked: 0 }).quiz, quiz);
});

test("currentIndex shows the last question once all are answered", () => {
  const qs = normalizeQuiz({ questions: [good(), good()] }, SLIDES);
  assert.equal(currentIndex({ questions: qs, answers: [0, 1] }, { viewing: null, picked: null }), 1);
  assert.equal(currentIndex({ questions: qs, answers: [0, 1] }, { viewing: 0, picked: null }), 0);
});
