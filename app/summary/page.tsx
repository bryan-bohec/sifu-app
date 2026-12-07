"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
import { Icon, type IconName } from "@/components/icons";
import { agentContext, useSession } from "@/lib/session";
import { clean, useGuard } from "@/lib/useAgentRunner";
import { postJSON } from "@/lib/client";
import { furthest } from "@/lib/flow";
import { DEMO_SUMMARY } from "@/lib/demo";
import { quizResults, quizScore } from "@/lib/quiz";
import type { EvidencePoint, Quiz, Rubric, Summary } from "@/lib/types";

const LEVELS = ["", "Absent", "Emerging", "Solid", "Excellent"];
const RUBRIC: { key: keyof Rubric; label: string }[] = [
  { key: "claim", label: "Clear claim in your own words" },
  { key: "evidence", label: "Reasons and examples" },
  { key: "counterarguments", label: "Handling objections" },
  { key: "material", label: "Use of course material" },
];

function Points({ items, quotes, empty }: { items: EvidencePoint[]; quotes?: boolean; empty: string }) {
  if (!items.length) return <p className="points empty">{empty}</p>;
  return (
    <ul className="points">
      {items.map((p, i) => (
        <li key={i}>
          {p.point} <SlideChips slides={p.slides} />
          {quotes && p.quote && <q className="quote">{p.quote}</q>}
        </li>
      ))}
    </ul>
  );
}

function FeedbackColumn({ icon, title, children }: { icon: IconName; title: string; children: React.ReactNode }) {
  return (
    <section className="feedback-col">
      <h2>
        <span className="feedback-icon">
          <Icon name={icon} size={18} />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function QuizSummary({ quiz }: { quiz: Quiz }) {
  const { correct, answered, total } = quizScore(quiz);
  const skipped = total - answered;
  const missed = quiz.questions
    .map((q, i) => ({ q, a: quiz.answers[i] }))
    .filter(({ q, a }) => a !== null && a !== undefined && a !== q.answer);
  return (
    <section className="sheet quiz-summary">
      <div className="quiz-summary-head">
        <h2 className="section-title">Quiz</h2>
        <p>
          {answered ? (
            <>
              <strong>
                {correct} of {total}
              </strong>{" "}
              correct{skipped ? `, ${skipped} skipped` : ""}
            </>
          ) : (
            "Skipped"
          )}
        </p>
      </div>
      <div className="meter" role="img" aria-label={`${correct} of ${total} correct`}>
        {quiz.questions.map((q, i) => {
          const a = quiz.answers[i];
          return <span key={q.id} className={a === q.answer ? "on" : a === null || a === undefined ? undefined : "miss"} />;
        })}
      </div>
      {missed.length > 0 ? (
        <ul className="points">
          {missed.map(({ q, a }) => (
            <li key={q.id}>
              <span className="quiz-missed-q">{q.prompt}</span>
              <span className="quiz-missed-a">
                You chose &ldquo;{q.options[a as number]}&rdquo;. The answer is &ldquo;{q.options[q.answer]}&rdquo;.{" "}
                <SlideChips slides={q.slides} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint" style={{ marginTop: 12 }}>
          {!answered
            ? "You skipped the quiz."
            : skipped
              ? "Every question you answered was correct."
              : "You answered every question correctly."}
        </p>
      )}
    </section>
  );
}

export default function SummaryPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.position);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  const assess = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError("");
    try {
      const summary: Summary = session.demo
        ? (await new Promise((r) => setTimeout(r, 1500)), DEMO_SUMMARY)
        : await postJSON<Summary>("/api/assess", {
            role: "facilitatorFeedback",
            ctx: agentContext(session),
            transcript: clean(session.debate),
            followup: clean(session.followup),
            quizResults: quizResults(session.quiz),
          });
      update((s) => ({ ...s, summary, stage: furthest(s.stage, "summary") }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The feedback couldn't be written.");
    } finally {
      setLoading(false);
    }
  }, [session, update]);

  useEffect(() => {
    if (!session || session.summary || started.current) return;
    started.current = true;
    assess();
  }, [session, assess]);

  if (!session) return null;
  const s = session.summary;

  return (
    <main className="page" id="main">
      <PageHead
        title="Your feedback"
        sub={
          <>
            You defended <strong>{session.position!.name}</strong> on &ldquo;{session.topic!.question}&rdquo;
          </>
        }
      />

      {!s ? (
        error ? (
          <div className="column" style={{ marginTop: 28 }}>
            <div className="alert alert-error" role="alert">
              <Icon name="alert" size={18} />
              {error}
            </div>
            <div className="page-footer">
              <button className="btn btn-primary" onClick={assess} disabled={loading}>
                <Icon name="retry" size={18} />
                Try again
              </button>
            </div>
          </div>
        ) : (
          <div className="loading" role="status">
            <span className="spinner" />
            The facilitator is reviewing your debate
          </div>
        )
      ) : (
        <>
          <section className="understanding">
            <h2 className="section-title">What you showed you understand</h2>
            <p className="understanding-text">{s.understanding}</p>
          </section>

          <div className="sheet feedback">
            <FeedbackColumn icon="check" title="Strong arguments">
              <Points items={s.strong} quotes empty="No standout arguments this time." />
            </FeedbackColumn>
            <FeedbackColumn icon="question" title="Missed concepts">
              <Points items={s.missed} empty="Nothing important was missed." />
            </FeedbackColumn>
            <FeedbackColumn icon="rise" title="To work on">
              <Points items={s.improve} empty="No suggestions this time." />
            </FeedbackColumn>
          </div>

          <section className="sheet rubric">
            <h2 className="section-title">How you argued</h2>
            <p className="hint">Based only on what you wrote in the debate and the follow-up answers.</p>
            <table className="rubric-table">
              <tbody>
                {RUBRIC.map((r) => {
                  const v = s.rubric[r.key];
                  return (
                    <tr key={r.key}>
                      <th scope="row">{r.label}</th>
                      <td className="meter-cell">
                        <div className="meter" role="img" aria-label={`${v} of 4`}>
                          {[1, 2, 3, 4].map((n) => (
                            <span key={n} className={n <= v ? "on" : undefined} />
                          ))}
                        </div>
                      </td>
                      <td className="rubric-level">
                        <strong>{LEVELS[v]}</strong> {v}/4
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {session.quiz && <QuizSummary quiz={session.quiz} />}

          <section className="reflection" aria-label="Your reflection">
            <div className="field">
              <label className="field-label" htmlFor="revision">
                One thing you would now revise or qualify
              </label>
              {session.reason && <p className="hint">Before the debate you wrote: &ldquo;{session.reason}&rdquo;</p>}
              <textarea
                id="revision"
                className="textarea"
                rows={4}
                maxLength={800}
                placeholder="What would you now say differently, or why do you keep your position?"
                value={session.revision ?? ""}
                onChange={(e) => update((x) => ({ ...x, revision: e.target.value }))}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="revisit">
                One concept or example to review next
              </label>
              <p className="hint">Start with the slides under Missed concepts and any quiz question you missed.</p>
              <textarea
                id="revisit"
                className="textarea"
                rows={4}
                maxLength={400}
                placeholder="e.g. the difference between necessary and unnecessary desires (Slide 6)"
                value={session.revisit ?? ""}
                onChange={(e) => update((x) => ({ ...x, revisit: e.target.value }))}
              />
            </div>
          </section>
          <p className="count">Your notes are saved with this debate.</p>

          <div className="page-footer">
            <button
              className="btn btn-primary"
              onClick={() => {
                update((x) => ({ ...x, stage: "done" }));
                router.push("/");
              }}
            >
              Finish and go home
            </button>
          </div>
        </>
      )}
    </main>
  );
}
