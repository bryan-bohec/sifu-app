"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
import { useSession } from "@/lib/session";
import { useGuard } from "@/lib/useAgentRunner";
import { postJSON } from "@/lib/client";
import type { Topic } from "@/lib/types";

export default function TopicsPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.topics?.length);
  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!session) return null;
  const topics = session.topics!;
  const current = selected ?? session.topic?.id ?? null;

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
      setError(e instanceof Error ? e.message : "Could not prepare that question.");
    } finally {
      setBusy(false);
    }
  };

  const choose = () => {
    const topic = topics.find((t) => t.id === current);
    if (!topic) return;
    const changed = session.topic?.id !== topic.id;
    update((s) => ({
      ...s,
      topic,
      stage: "brainstorm",
      ...(changed
        ? { brainstorm: [], debate: [], debateStep: 0, followup: [], followupStep: 0, position: undefined, opponents: undefined, reason: undefined, summary: undefined }
        : {}),
    }));
    router.push("/brainstorm");
  };

  return (
    <main className="page">
      <PageHead title="Choose a debate topic." sub={`Suggested from ${session.material?.fileName}`} />

      <div className="topic-list" role="radiogroup" aria-label="Debate topics">
        {topics.map((t, i) => (
          <div
            key={t.id}
            role="radio"
            tabIndex={0}
            aria-checked={current === t.id}
            className={`card topic ${current === t.id ? "selected" : ""}`}
            onClick={() => setSelected(t.id)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelected(t.id))}
          >
            <span className="num">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <div className="q">{t.question}</div>
              {t.why && <div className="why">Why debate this: {t.why}</div>}
              {(t.slides.length > 0 || t.positions.length > 0) && (
                <div className="chips" onClick={(e) => e.stopPropagation()}>
                  {t.slides.length > 0 && <>From your material: <SlideChips slides={t.slides} /></>}
                  {t.positions.length > 0 && (
                    <span style={{ marginLeft: t.slides.length ? 6 : 0 }}>
                      · Positions: {t.positions.map((p) => p.name).join(", ")}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {!session.demo && (
          <div>
            <label className="field-label" htmlFor="custom">
              Or debate your own question from this material
            </label>
            <div className="custom-topic">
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
              <button className="btn btn-secondary" onClick={addCustom} disabled={busy || custom.trim().length < 8}>
                {busy ? "Preparing…" : "Add"}
              </button>
            </div>
            {error && <div className="alert alert-error" style={{ margin: "10px 0 0" }}>{error}</div>}
          </div>
        )}
      </div>

      <div className="bottom-actions">
        <button className="btn btn-primary" disabled={!current} onClick={choose}>
          Select topic →
        </button>
      </div>
    </main>
  );
}
