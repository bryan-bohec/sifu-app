"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStatus } from "@/components/ui";
import { Icon } from "@/components/icons";
import { emptySession, STAGE_ROUTE, useSession } from "@/lib/session";
import { setPendingFile } from "@/lib/pendingFile";
import { DEMO_MATERIAL } from "@/lib/demo";

const MAX_BYTES = 20 * 1024 * 1024;

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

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
    if (ext !== "pptx" && ext !== "pdf") return setError("That file type isn't supported. Choose a .pptx or .pdf file.");
    if (f.size > MAX_BYTES) return setError("That file is over 20 MB. Choose a smaller file, or export fewer slides.");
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
    <main className="page" id="main">
      <div className="home-hero">
        <section>
          <h1 className="home-title">Learn a topic by defending it.</h1>
          <p className="home-lede">
            Upload your lecture slides. SIFU finds a question worth arguing about, you defend one side against AI
            debaters, and a facilitator shows you what to review next.
          </p>

          <div className="upload">
            {status && !live && (
              <div className="alert alert-note" role="status">
                <Icon name="alert" size={18} />
                <span>
                  The AI agents aren&apos;t connected on this server, so uploads are off. You can still try the demo debate.
                  {process.env.NODE_ENV === "development" && (
                    <>
                      {" "}
                      To connect them, add <code>OPENROUTER_API_KEY</code> to <code>.env.local</code> and restart.
                    </>
                  )}
                </span>
              </div>
            )}

            <div
              className={`dropzone${drag ? " drag" : ""}${file ? " has-file" : ""}`}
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
              <span className="dropzone-icon">
                <Icon name={file ? "file" : "upload"} size={22} />
              </span>
              <div className="dropzone-text">
                <p className="dropzone-title">{file ? file.name : "Drop your lecture slides here"}</p>
                <p className="dropzone-sub">{file ? `${formatSize(file.size)}, ready to read` : ".pdf or .pptx, up to 20 MB"}</p>
              </div>
              <button className="btn btn-secondary" onClick={() => input.current?.click()}>
                {file ? "Choose another file" : "Choose a file"}
              </button>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                <Icon name="alert" size={18} />
                {error}
              </div>
            )}

            <div className="upload-actions">
              <button className="btn btn-primary" disabled={!file || !live} onClick={upload}>
                Start with these slides
              </button>
              <span className="or">or</span>
              <button className="btn btn-secondary" onClick={startDemo}>
                <Icon name="play" size={16} />
                Try the demo debate
              </button>
            </div>
          </div>
        </section>

        <figure className="sheet preview" aria-label="Example from the demo debate">
          <p className="preview-q">What makes a life good?</p>
          <PreviewLine tone="a" letter="A" name="Aristotle" role="Opponent A">
            A good life means building virtues like courage and wisdom, not only feeling content.
          </PreviewLine>
          <PreviewLine tone="you" letter="Y" name="You" role="Epicurus" mine>
            A simple life with close friends and no needless worries is already a good one.
          </PreviewLine>
          <PreviewLine tone="b" letter="B" name="Confucius" role="Opponent B">
            Can you live well while neglecting the people around you?
          </PreviewLine>
          <figcaption>Each speaker keeps one color for the whole debate.</figcaption>
        </figure>
      </div>

      <ol className="how" aria-label="How it works">
        <li>
          <span className="how-num">1</span>
          <div>
            <p className="how-title">Prepare</p>
            <p className="how-text">Pick a question from your slides and think it through with a brainstorm agent.</p>
          </div>
        </li>
        <li>
          <span className="how-num">2</span>
          <div>
            <p className="how-title">Debate</p>
            <p className="how-text">
              Defend your side over three rounds, then answer the facilitator&apos;s two follow-up questions.
            </p>
          </div>
        </li>
        <li>
          <span className="how-num">3</span>
          <div>
            <p className="how-title">Quiz</p>
            <p className="how-text">Five quick questions on the material show which concepts stuck.</p>
          </div>
        </li>
        <li>
          <span className="how-num">4</span>
          <div>
            <p className="how-title">Reflect</p>
            <p className="how-text">Get feedback linked to your slides and note what to revise.</p>
          </div>
        </li>
      </ol>

      {history.length > 0 && (
        <section className="history" aria-labelledby="history-title">
          <h2 id="history-title" className="section-title">
            Your debates
          </h2>
          <ul className="history-list sheet">
            {history.map((s) => {
              const finished = s.stage === "done" || s.stage === "summary";
              return (
                <li key={s.id} className="history-item">
                  <div className="history-main">
                    <p className="history-q">{s.topic?.question}</p>
                    <p className="history-meta">
                      <span>{s.position ? `You defended ${s.position.name}` : "Side not chosen yet"}</span>
                      <span className="file-name">{s.demo ? "Demo debate" : s.material?.fileName}</span>
                      <span>
                        {new Date(s.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </p>
                  </div>
                  <span className={`tag${finished ? " done" : ""}`}>{finished ? "Finished" : "In progress"}</span>
                  <div className="history-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        const r = resume(s.id);
                        if (r) router.push(STAGE_ROUTE[r.stage]);
                      }}
                    >
                      {finished ? "View feedback" : "Continue"}
                    </button>
                    <button className="icon-btn" aria-label={`Delete the debate "${s.topic?.question}"`} onClick={() => remove(s.id)}>
                      <Icon name="trash" size={18} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}

function PreviewLine({
  tone,
  letter,
  name,
  role,
  mine,
  children,
}: {
  tone: "you" | "a" | "b";
  letter: string;
  name: string;
  role: string;
  mine?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`msg ${tone}${mine ? " is-you" : ""}`}>
      <span className={`avatar ${tone}`} aria-hidden>
        {letter}
      </span>
      <div className="msg-body">
        <p className="msg-head">
          <span className="msg-name">{name}</span>
          <span className="msg-role">{role}</span>
        </p>
        <p className="msg-text">{children}</p>
      </div>
    </div>
  );
}
