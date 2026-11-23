"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
import { agentContext, useSession } from "@/lib/session";
import { clean, useGuard } from "@/lib/useAgentRunner";
import { postJSON } from "@/lib/client";
import { DEMO_SUMMARY } from "@/lib/demo";
import type { EvidencePoint, Rubric, Summary } from "@/lib/types";

const LEVELS = ["", "Absent", "Emerging", "Solid", "Excellent"];
const RUBRIC: { key: keyof Rubric; label: string }[] = [
  { key: "claim", label: "Clear claim in your own words" },
  { key: "evidence", label: "Reasons and examples" },
  { key: "counterarguments", label: "Handling objections" },
  { key: "material", label: "Use of course material" },
];

function Points({ items, quotes }: { items: EvidencePoint[]; quotes?: boolean }) {
  return (
    <ul>
      {items.map((p, i) => (
        <li key={i}>
          {p.point} <SlideChips slides={p.slides} />
          {quotes && p.quote && <span className="quote">You said: “{p.quote}”</span>}
        </li>
      ))}
    </ul>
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
          });
      update((s) => ({ ...s, summary, stage: s.stage === "done" ? "done" : "summary" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Feedback could not be generated.");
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
    <main className="page">
      <PageHead title="Summary" sub="Your facilitator's feedback on the debate." />

      {!s ? (
        error ? (
          <>
            <div className="alert alert-error">{error}</div>
            <div className="bottom-actions" style={{ maxWidth: 640, margin: "20px auto 0" }}>
              <button className="btn btn-primary" onClick={assess} disabled={loading}>
                Retry
              </button>
            </div>
          </>
        ) : (
          <div className="center muted">
            <div className="spinner" />
            Facilitator Agent is reviewing your debate…
          </div>
        )
      ) : (
        <>
          <section className="card understanding">
            <h3>Your understanding</h3>
            <p>{s.understanding}</p>
          </section>

          <div className="sum-grid">
            <section className="card sum-card">
              <h3>Strong arguments</h3>
              <Points items={s.strong} quotes />
            </section>
            <section className="card sum-card c2">
              <h3>Missed concepts</h3>
              <Points items={s.missed} />
            </section>
            <section className="card sum-card c3">
              <h3>Areas for improvement</h3>
              <Points items={s.improve} />
            </section>
          </div>

          <section className="card rubric">
            <h3>How you argued</h3>
            <div className="muted" style={{ fontSize: 12 }}>
              Based only on what you wrote in the debate and follow-up answers.
            </div>
            {RUBRIC.map((r) => (
              <div className="rubric-row" key={r.key}>
                <span>{r.label}</span>
                <div className="bar" aria-label={`${s.rubric[r.key]} of 4`}>
                  {[1, 2, 3, 4].map((n) => (
                    <span key={n} className={n <= s.rubric[r.key] ? "on" : ""} />
                  ))}
                </div>
                <span className="lvl">
                  {s.rubric[r.key]}/4 · {LEVELS[s.rubric[r.key]]}
                </span>
              </div>
            ))}
          </section>

          <section className="reflection">
            <div>
              <label className="field-label" htmlFor="revision">
                One revision or qualification to my position
              </label>
              {session.reason && <div className="hint" style={{ margin: "0 0 8px" }}>Before the debate you wrote: “{session.reason}”</div>}
              <textarea
                id="revision"
                className="textarea"
                rows={4}
                maxLength={800}
                placeholder="What would you now say differently — or why do you keep your position?"
                value={session.revision ?? ""}
                onChange={(e) => update((x) => ({ ...x, revision: e.target.value }))}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="revisit">
                One concept or example to review next
              </label>
              <div className="hint" style={{ margin: "0 0 8px" }}>
                Tip: open the slides cited under Missed concepts.
              </div>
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

          <div className="bottom-actions">
            <button
              className="btn btn-primary"
              onClick={() => {
                update((x) => ({ ...x, stage: "done" }));
                router.push("/");
              }}
            >
              ← Back to Home
            </button>
          </div>
        </>
      )}
    </main>
  );
}
