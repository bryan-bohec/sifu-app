"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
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
          if (!file) throw new Error("The upload was interrupted. Please choose your file again.");
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/parse", { method: "POST", body: form });
          const j = await res.json();
          if (!res.ok) throw new Error(j.error || "Could not read the file.");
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
        setError(e instanceof Error ? e.message : "Something went wrong.");
        setPhase("error");
      }
    })();
  }, [session, update]);

  if (!session) return null;
  const m = session.material;
  const unit = m?.kind === "pdf" ? "pages" : "slides";
  const ctx = agentContext(session);

  return (
    <main className="page">
      <PageHead title="Preparing your debate." sub="Your facilitator is reviewing the uploaded slides." />

      <div className="card file-card">
        <div className="name">{m?.fileName ?? "Reading your file…"}</div>
        <div className="meta">
          {m ? `${ctx.slides.length} ${unit} · uploaded successfully` : "Extracting text…"}
          {session.course ? ` · ${session.course}` : ""}
        </div>
      </div>

      {phase === "done" ? (
        <>
          <p className="done-title">Analysis Finished!</p>
          <p className="center muted" style={{ fontSize: 14 }}>
            {session.topics?.length} debate topics found in your material.
          </p>
          <div className="bottom-actions">
            <button className="btn btn-primary" onClick={() => router.push("/topics")}>
              View topics →
            </button>
          </div>
        </>
      ) : phase === "error" ? (
        <>
          <div className="alert alert-error">{error}</div>
          <div className="bottom-actions" style={{ maxWidth: 640, margin: "24px auto 0" }}>
            <button className="btn btn-primary" onClick={() => router.push("/")}>
              ← Choose another file
            </button>
          </div>
        </>
      ) : (
        <div className="progress">
          <div className="progress-track">
            <div className="progress-bar" style={{ width: phase === "parsing" ? "30%" : "75%" }} />
          </div>
          {phase === "parsing" ? "Extracting text from your material…" : "Facilitator Agent is analyzing…"}
        </div>
      )}
    </main>
  );
}
