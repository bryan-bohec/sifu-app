"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Confirm, PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
import { Icon } from "@/components/icons";
import { useSession } from "@/lib/session";
import { useGuard } from "@/lib/useAgentRunner";
import { postJSON } from "@/lib/client";
import { furthest } from "@/lib/flow";
import type { Importance, Topic } from "@/lib/types";

const RANK_LABEL: Record<Importance, string> = {
  core: "Most central",
  important: "Also important",
  side: "Side topic",
};

export default function TopicsPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.topics?.length);
  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (!session) return null;
  const topics = session.topics!;
  const current = selected ?? session.topic?.id ?? null;
  const tooShort = custom.trim().length < 8;
  const total = session.material?.slides.length ?? 0;
  const unit = session.material?.kind === "pdf" ? "pages" : "slides";

  const addCustom = async () => {
    const q = custom.trim();
    if (q.length < 8) return;
    setBusy(true);
    setError("");
    try {
      const r = await postJSON<{ topics: Topic[] }>("/api/analyze", {
        slides: session.material!.slides,
        fileName: session.material!.fileName,
        customQuestion: q,
      });
      const t = r.topics[0];
      update((s) => ({ ...s, topics: [...(s.topics ?? []), t] }));
      setSelected(t.id);
      setCustom("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "That question couldn't be prepared. Try rewording it.");
    } finally {
      setBusy(false);
    }
  };

  const changing = !!session.topic && session.topic.id !== current;
  const choose = () => {
    const topic = topics.find((t) => t.id === current);
    if (!topic) return;
    const changed = session.topic?.id !== topic.id;
    update((s) =>
      changed
        ? {
            ...s,
            topic,
            stage: "brainstorm",
            brainstorm: [],
            draft: undefined,
            position: undefined,
            opponents: undefined,
            reason: undefined,
            debate: [],
            debateStep: 0,
            followup: [],
            followupStep: 0,
            quiz: undefined,
            summary: undefined,
          }
        : { ...s, stage: furthest(s.stage, "brainstorm") },
    );
    router.push("/brainstorm");
  };
  // Only ask when switching would throw away something the student wrote.
  const losesWork = changing && session.brainstorm.some((m) => m.speaker === "you");

  return (
    <main className="page" id="main">
      <div className="column">
        <PageHead
          title="Pick a question to debate"
          sub={
            <>
              Ranked by how central they are to <span className="file-name">{session.material?.fileName}</span>. Each has more
              than one defensible answer.
            </>
          }
        />

        <div className="topic-list" role="radiogroup" aria-label="Debate questions">
          {topics.map((t) => {
            const checked = current === t.id;
            return (
              <div
                key={t.id}
                role="radio"
                tabIndex={0}
                aria-checked={checked}
                className={`option${checked ? " is-selected" : ""}`}
                onClick={() => setSelected(t.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelected(t.id))}
              >
                <span className="radio" aria-hidden />
                <div className="option-body">
                  {(t.own || t.importance) && (
                    <span className={`tag rank${t.importance === "core" ? " top" : ""}`}>{t.own ? "Your question" : RANK_LABEL[t.importance!]}</span>
                  )}
                  <p className="topic-q">{t.question}</p>
                  {t.why && (
                    <p className="topic-why">
                      <b>Why it&apos;s worth arguing:</b> {t.why}
                    </p>
                  )}
                  {(t.positions.length > 0 || t.slides.length > 0) && (
                    <div className="topic-meta" onClick={(e) => e.stopPropagation()}>
                      {t.idea && <span>Main idea: {t.idea}</span>}
                      {t.positions.length > 0 && (
                        <span>
                          {t.positions.length} sides: {t.positions.map((p) => p.name).join(", ")}
                        </span>
                      )}
                      {t.slides.length > 0 && (
                        <span>
                          Covers {t.slides.length} of {total} {unit}: <SlideChips slides={t.slides} max={4} />
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {!session.demo && (
            <div className="custom-q">
              <label className="field-label" htmlFor="custom">
                Or ask your own question
              </label>
              <p className="hint">SIFU checks that your material can support at least two answers.</p>
              <div className="custom-row">
                <input
                  id="custom"
                  className="input"
                  placeholder="e.g. When is a monolith better than microservices?"
                  value={custom}
                  maxLength={200}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCustom()}
                  disabled={busy}
                />
                <button className="btn btn-secondary" onClick={addCustom} disabled={busy || tooShort}>
                  {busy ? "Checking" : "Add question"}
                </button>
              </div>
              {error && (
                <div className="alert alert-error" role="alert">
                  <Icon name="alert" size={18} />
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="page-footer">
          <button className="btn btn-primary" disabled={!current} onClick={() => (losesWork ? setConfirming(true) : choose())}>
            {session.topic && !changing ? "Continue with this question" : "Debate this question"}
          </button>
        </div>
      </div>

      {confirming && (
        <Confirm
          title="Switch to another question?"
          body="This starts over: your brainstorm on the current question, and any debate, quiz and feedback, will be cleared."
          confirmLabel="Switch question"
          cancelLabel="Keep this one"
          onCancel={() => setConfirming(false)}
          onConfirm={choose}
        />
      )}
    </main>
  );
}
