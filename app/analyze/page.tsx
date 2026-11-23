"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
import { Icon } from "@/components/icons";
import { agentContext, useSession } from "@/lib/session";
import { useGuard } from "@/lib/useAgentRunner";
import { takePendingFile } from "@/lib/pendingFile";
import { postJSON } from "@/lib/client";
import { DEMO_COURSE, DEMO_TOPICS } from "@/lib/demo";
import type { Material, SubjectType, Topic } from "@/lib/types";

type Phase = "parsing" | "analyzing" | "done" | "error";

export default function AnalyzePage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => s.stage === "analyze" || !!s.topics);
  const [phase, setPhase] = useState<Phase>("parsing");
  const [error, setError] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (!session || started.current) return;
    started.current = true;

    if (session.topics?.length) {
      setPhase("done");
      return;
    }

    (async () => {
      try {
        let material: Material | undefined = session.material;
        if (!material) {
          const file = takePendingFile();
          if (!file) throw new Error("The upload was interrupted. Go back and choose your file again.");
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/parse", { method: "POST", body: form });
          const j = await res.json();
          if (!res.ok) throw new Error(j.error || "This file couldn't be read.");
          material = j as Material;
          update((s) => ({ ...s, material }));
        }
        setPhase("analyzing");

        if (session.demo) {
          await new Promise((r) => setTimeout(r, 2000));
          update((s) => ({ ...s, course: DEMO_COURSE, subjectType: "interpretive", topics: DEMO_TOPICS, stage: "topics" }));
        } else {
          const r = await postJSON<{ course: string; subjectType: SubjectType; topics: Topic[] }>("/api/analyze", {
            slides: material.slides,
            fileName: material.fileName,
          });
          update((s) => ({ ...s, course: r.course, subjectType: r.subjectType, topics: r.topics, stage: "topics" }));
        }
        setPhase("done");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong while reading your slides.");
        setPhase("error");
      }
    })();
  }, [session, update]);

  if (!session) return null;
  const m = session.material;
  const unit = m?.kind === "pdf" ? "pages" : "slides";
  const ctx = agentContext(session);
  const failedAt: Phase | null = phase === "error" ? (m ? "analyzing" : "parsing") : null;

  const stepState = (s: "parsing" | "analyzing") => {
    if (failedAt === s) return "failed";
    if (phase === "done" || (s === "parsing" && (phase === "analyzing" || failedAt === "analyzing"))) return "done";
    if (phase === s) return "now";
    return "todo";
  };

  const steps = [
    { key: "parsing" as const, label: m ? `Read ${ctx.slides.length} ${unit}` : `Read the text on your ${unit}` },
    { key: "analyzing" as const, label: "Find questions your material can support" },
  ];

  return (
    <main className="page" id="main">
      <div className="column">
        <PageHead
          title={phase === "done" ? "Your slides are ready" : "Reading your slides"}
          sub="SIFU looks for questions where your course material supports more than one answer."
        />

        <section className="sheet analyze" aria-live="polite">
          <div className="file-row">
            <span className="file-row-icon">
              <Icon name="file" size={22} />
            </span>
            <div>
              <p className="file-row-name">{m?.fileName ?? "Your file"}</p>
              <p className="file-row-meta">{session.course ?? (m ? `${ctx.slides.length} ${unit}` : "Uploading")}</p>
            </div>
          </div>

          <ol className="checklist">
            {steps.map((s) => {
              const state = stepState(s.key);
              return (
                <li key={s.key} className={state === "failed" ? "todo" : state}>
                  <span className="check-icon">
                    {state === "done" && <Icon name="check" size={16} />}
                    {state === "failed" && <Icon name="x" size={16} />}
                  </span>
                  {s.label}
                </li>
              );
            })}
          </ol>

          {phase === "done" && (
            <div className="analyze-end">
              <p>
                Found <strong>{session.topics?.length} questions</strong> to debate.
              </p>
              <button className="btn btn-primary" onClick={() => router.push("/topics")}>
                See the questions
              </button>
            </div>
          )}

          {phase === "error" && (
            <div className="analyze-end">
              <div className="alert alert-error" role="alert">
                <Icon name="alert" size={18} />
                {error}
              </div>
              <button className="btn btn-secondary" onClick={() => router.push("/")}>
                <Icon name="arrowLeft" size={16} />
                Choose another file
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
