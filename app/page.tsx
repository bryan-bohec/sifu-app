"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead, useStatus } from "@/components/ui";
import { emptySession, STAGE_ROUTE, useSession } from "@/lib/session";
import { setPendingFile } from "@/lib/pendingFile";
import { DEMO_MATERIAL } from "@/lib/demo";

const MAX_BYTES = 20 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const { start, history, resume, remove } = useSession();
  const status = useStatus();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const startDemo = () => {
    start({ ...emptySession(true), stage: "analyze", material: DEMO_MATERIAL });
    router.push("/analyze");
  };

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") startDemo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (f: File | undefined) => {
    setError("");
    if (!f) return;
    const ext = f.name.toLowerCase().split(".").pop();
    if (ext !== "pptx" && ext !== "pdf") return setError("Please choose a .pptx or .pdf file.");
    if (f.size > MAX_BYTES) return setError("This file is larger than 20 MB.");
    setFile(f);
  };

  const upload = () => {
    if (!file) return;
    setPendingFile(file);
    start({ ...emptySession(false), stage: "analyze" });
    router.push("/analyze");
  };

  const live = status?.live;

  return (
    <main className="page">
      <PageHead title="Learn by debating." sub="Upload your lecture slides to get started." />

      {status && !live && (
        <div className="alert alert-info">
          Live agents are off: add <code>OPENROUTER_API_KEY</code> to <code>.env.local</code> and restart the server.
          Meanwhile you can{" "}
          <button className="btn-link" onClick={startDemo}>
            try the scripted demo scenario
          </button>
          .
        </div>
      )}

      <div
        className={`dropzone ${drag ? "drag" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files[0]);
        }}
      >
        <input
          ref={input}
          type="file"
          accept=".pptx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          hidden
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {file ? (
          <>
            <h2>File Uploaded</h2>
            <p>{file.name}</p>
            <button className="btn btn-primary" onClick={() => input.current?.click()}>
              Change file
            </button>
          </>
        ) : (
          <>
            <div className="arrow" aria-hidden>
              ↑
            </div>
            <h2>Upload .pptx or .pdf</h2>
            <p>Choose your class slides — or drag them here</p>
            <button className="btn btn-primary" onClick={() => input.current?.click()}>
              Select file
            </button>
          </>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="bottom-actions" style={{ maxWidth: 640, margin: "32px auto 0" }}>
        <button className="btn btn-secondary" onClick={startDemo}>
          Try demo scenario
        </button>
        <button className="btn btn-primary" disabled={!file || !live} onClick={upload}>
          Upload slides →
        </button>
      </div>

      {history.length > 0 && (
        <section className="history">
          <h3>Recent sessions</h3>
          {history.map((s) => (
            <div key={s.id} className="card history-item">
              <div style={{ minWidth: 0 }}>
                <div className="q">{s.topic?.question}</div>
                <div className="meta">
                  {s.position ? `Defended ${s.position.name} · ` : ""}
                  {s.material?.fileName} · {new Date(s.updatedAt).toLocaleDateString()}
                  {s.demo ? " · demo" : ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    const r = resume(s.id);
                    if (r) router.push(STAGE_ROUTE[r.stage]);
                  }}
                >
                  {s.stage === "done" || s.stage === "summary" ? "View summary" : "Resume"}
                </button>
                <button className="btn btn-secondary btn-sm" aria-label="Delete session" onClick={() => remove(s.id)}>
                  ✕
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
