"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Confirm, PageHead, type Tone } from "@/components/ui";
import { RichText, SlideChips } from "@/components/Slides";
import { Icon } from "@/components/icons";
import { agentContext, useSession } from "@/lib/session";
import { clean, useGuard } from "@/lib/useAgentRunner";
import { postJSON } from "@/lib/client";
import { DEMO_QUIZ } from "@/lib/demo";
import { checkAnswer, currentIndex, firstUnanswered, quizScore } from "@/lib/quiz";
import type { QuizQuestion, Session } from "@/lib/types";

const CITES = /\[(?:Slides?|Pages?|p\.)\s*\d/i;

/** A question about one of the debate's sides takes that side's color. */
function toneOf(about: string | undefined, s: Session): Tone | null {
  if (!about) return null;
  const a = about.toLowerCase();
  if (s.position && a.includes(s.position.name.toLowerCase())) return "you";
  const i = (s.opponents ?? []).findIndex((o) => a.includes(o.name.toLowerCase()));
  return i === 0 ? "a" : i === 1 ? "b" : null;
}

export default function QuizPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.position);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const started = useRef(false);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError("");
    try {
      const questions: QuizQuestion[] = session.demo
        ? (await new Promise((r) => setTimeout(r, 1200)), DEMO_QUIZ)
        : (
            await postJSON<{ questions: QuizQuestion[] }>("/api/quiz", {
              role: "facilitatorFeedback",
              ctx: agentContext(session),
              transcript: clean(session.debate),
              followup: clean(session.followup),
            })
          ).questions;
      update((s) => ({
        ...s,
        quiz: { questions, answers: questions.map(() => null) },
        stage: s.stage === "summary" || s.stage === "done" ? s.stage : "quiz",
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The quiz couldn't be written.");
    } finally {
      setLoading(false);
    }
  }, [session, update]);

  useEffect(() => {
    if (!session || session.quiz || started.current) return;
    started.current = true;
    if (session.stage === "followup") update((s) => ({ ...s, stage: "quiz" }));
    load();
  }, [session, load, update]);

  if (!session) return null;
  const quiz = session.quiz;
  const n = quiz?.questions.length ?? 0;
  const open = quiz ? firstUnanswered(quiz) : -1;
  const allDone = !!quiz && open === -1;
  const answeredSome = !!quiz && quizScore(quiz).answered > 0;

  const goFeedback = () => {
    update((s) => ({ ...s, stage: s.stage === "done" ? "done" : "summary" }));
    router.push("/summary");
  };

  return (
    <main className="page" id="main">
      <div className="column">
        <PageHead
          title="Quick quiz"
          sub={
            <>
              {n ? `${n} questions` : "A few questions"} on the material behind &ldquo;{session.topic!.question}&rdquo;. You
              see the answer after each one.
            </>
          }
        >
          {quiz && !allDone && (
            <button className="btn btn-quiet" onClick={() => setConfirming(true)}>
              Skip the quiz
            </button>
          )}
        </PageHead>

        {!quiz ? (
          error ? (
            <div style={{ marginTop: 28 }}>
              <div className="alert alert-error" role="alert">
                <Icon name="alert" size={18} />
                {error}
              </div>
              <div className="page-footer">
                <button className="btn btn-secondary" onClick={goFeedback}>
                  Skip to feedback
                </button>
                <button className="btn btn-primary" onClick={load} disabled={loading}>
                  <Icon name="retry" size={18} />
                  Try again
                </button>
              </div>
            </div>
          ) : (
            <div className="loading" role="status">
              <span className="spinner" />
              The facilitator is writing questions from your slides
            </div>
          )
        ) : (
          (() => {
            const i = currentIndex(quiz, { viewing, picked });
            const q = quiz.questions[i];
            const chosen = quiz.answers[i];
            const revealed = chosen !== null && chosen !== undefined;
            const selection = revealed ? chosen : picked;
            const right = revealed && chosen === q.answer;
            const tone = toneOf(q.about, session);
            const score = quizScore(quiz);

            const check = () => {
              const r = checkAnswer(quiz, { viewing, picked });
              if (r.quiz === quiz) return;
              setViewing(r.view.viewing);
              setPicked(r.view.picked);
              update((s) => ({ ...s, quiz: r.quiz }));
            };
            const goTo = (k: number | null) => {
              setPicked(null);
              setViewing(k);
            };

            return (
              <>
                <ol className="quiz-progress" aria-label="Quiz progress">
                  {quiz.questions.map((qq, k) => {
                    const a = quiz.answers[k];
                    const done = a !== null && a !== undefined;
                    const ok = done && a === qq.answer;
                    const cls = `quiz-dot${done ? (ok ? " right" : " wrong") : ""}${k === i ? " now" : ""}`;
                    return (
                      <li key={qq.id}>
                        {done ? (
                          <button
                            className={cls}
                            onClick={() => goTo(k)}
                            aria-current={k === i ? "step" : undefined}
                            aria-label={`Question ${k + 1}, ${ok ? "correct" : "wrong"}. Review it`}
                          >
                            <Icon name={ok ? "check" : "x"} size={16} />
                          </button>
                        ) : (
                          <span className={cls} aria-current={k === i ? "step" : undefined}>
                            <span className="visually-hidden">Question </span>
                            {k + 1}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>

                <section className="sheet quiz-card" aria-labelledby="quiz-q">
                  <p className="quiz-meta">
                    <span>
                      Question {i + 1} of {n}
                    </span>
                    {q.about && <span className={`quiz-about${tone ? ` ${tone}` : ""}`}>{q.about}</span>}
                  </p>
                  <h2 id="quiz-q" className="quiz-prompt">
                    {q.prompt}
                  </h2>

                  <div className="quiz-options" role="radiogroup" aria-labelledby="quiz-q">
                    {q.options.map((opt, k) => {
                      const isAnswer = k === q.answer;
                      const state = revealed
                        ? `${isAnswer ? " is-correct" : k === chosen ? " is-wrong" : ""}${k === chosen ? " is-chosen" : ""}`
                        : selection === k
                          ? " is-selected"
                          : "";
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={selection === k}
                          disabled={revealed}
                          className={`option quiz-option${state}`}
                          onClick={() => setPicked(k)}
                        >
                          <span className="radio" aria-hidden />
                          <span className="option-body">{opt}</span>
                          {revealed && isAnswer && (
                            <span className="quiz-mark right">
                              <Icon name="check" size={16} />
                              Correct answer
                            </span>
                          )}
                          {revealed && !isAnswer && k === chosen && (
                            <span className="quiz-mark wrong">
                              <Icon name="x" size={16} />
                              Your answer
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {revealed && (
                    <div className={`quiz-explain ${right ? "right" : "wrong"}`} role="status">
                      <p className="quiz-verdict">{right ? "Correct." : "Not quite."}</p>
                      {q.explain && (
                        <p>
                          <RichText text={q.explain} /> {!CITES.test(q.explain) && <SlideChips slides={q.slides} />}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="quiz-actions">
                    {!revealed ? (
                      <button className="btn btn-primary" disabled={picked === null} onClick={check}>
                        Check answer
                      </button>
                    ) : allDone ? (
                      <>
                        <p className="quiz-score">
                          You got <strong>{score.correct} of {n}</strong> right.
                        </p>
                        <button className="btn btn-primary" onClick={goFeedback} autoFocus>
                          See my feedback
                        </button>
                      </>
                    ) : (
                      <button className="btn btn-primary" onClick={() => goTo(null)} autoFocus>
                        {open === i + 1 ? "Next question" : `Go to question ${open + 1}`}
                      </button>
                    )}
                  </div>
                </section>
              </>
            );
          })()
        )}
      </div>

      {confirming && (
        <Confirm
          title={answeredSome ? "Skip the remaining questions?" : "Skip the quiz?"}
          body={
            answeredSome
              ? "Your feedback will count only the questions you've answered."
              : "The quiz shows which concepts stuck. Without it, your feedback is based on the debate only."
          }
          confirmLabel="Skip to feedback"
          cancelLabel="Keep going"
          onCancel={() => setConfirming(false)}
          onConfirm={goFeedback}
        />
      )}
    </main>
  );
}
