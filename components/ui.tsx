"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/session";
import { ROUND_NAMES, turnOrder } from "@/lib/controller";
import type { Msg, Session, Speaker } from "@/lib/types";
import { RichText } from "./Slides";

/* ---------- Live/demo status ---------- */
let statusCache: Promise<{ live: boolean; model: string }> | null = null;
export function useStatus() {
  const [status, setStatus] = useState<{ live: boolean; model: string } | null>(null);
  useEffect(() => {
    statusCache ??= fetch("/api/status")
      .then((r) => r.json())
      .catch(() => ({ live: false, model: "" }));
    statusCache.then(setStatus);
  }, []);
  return status;
}

const STEPS: { label: string; stages: Session["stage"][] }[] = [
  { label: "Prepare", stages: ["topics", "brainstorm", "position"] },
  { label: "Debate", stages: ["debate"] },
  { label: "Reflect", stages: ["followup", "summary", "done"] },
];

export function TopBar() {
  const { session } = useSession();
  const status = useStatus();
  const pathname = usePathname();
  const stage = session?.stage;
  const inFlow = pathname !== "/" && stage && stage !== "upload" && stage !== "analyze";
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="logo">
          SIFU
        </Link>
        {inFlow && (
          <nav className="steps" aria-label="Progress">
            {STEPS.map((s, i) => (
              <span key={s.label} className={s.stages.includes(stage!) ? "on" : ""}>
                {i > 0 && <span style={{ margin: "0 6px" }}>›</span>}
                {s.label}
              </span>
            ))}
          </nav>
        )}
        {session?.demo && pathname !== "/" ? (
          <span className="mode-badge demo">Demo · scripted DP3 scenario</span>
        ) : status ? (
          <span className="mode-badge" title={status.model}>
            {status.live ? `Live agents · ${status.model}` : "Live agents off"}
          </span>
        ) : null}
      </div>
    </header>
  );
}

export function PageHead({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

/* ---------- Messages ---------- */
export function speakerInfo(sp: Speaker, s: Session | null): { name: string; letter: string; cls: string } {
  switch (sp) {
    case "you":
      return { name: "You", letter: "Y", cls: "you" };
    case "brainstorm":
      return { name: "Brainstorm Agent", letter: "B", cls: "" };
    case "facilitator":
      return { name: "Facilitator Agent", letter: "F", cls: "" };
    case "agentA":
      return (s?.opponents?.length ?? 2) === 1
        ? { name: `Debate Agent: ${s?.opponents?.[0]?.name ?? ""}`, letter: "D", cls: "" }
        : { name: `Debate Agent A: ${s?.opponents?.[0]?.name ?? ""}`, letter: "A", cls: "" };
    case "agentB":
      return { name: `Debate Agent B: ${s?.opponents?.[1]?.name ?? ""}`, letter: "B", cls: "b" };
  }
}

export function MessageCard({
  msg,
  onRetry,
  tag,
  highlight,
}: {
  msg: Msg;
  onRetry?: () => void;
  tag?: string;
  highlight?: boolean;
}) {
  const { session } = useSession();
  const info = speakerInfo(msg.speaker, session);
  const isYou = msg.speaker === "you";
  return (
    <div className={`card msg ${isYou ? "you" : "agent"}${highlight ? " speaking" : ""}`}>
      <div className={`avatar ${info.cls}`}>{info.letter}</div>
      <div className="msg-body">
        <div className="msg-name">
          {info.name}
          {tag && <span className="round-tag">{tag}</span>}
        </div>
        {msg.error ? (
          <div className="msg-error">
            {msg.text ? <span>{msg.text}</span> : null}
            <span>Couldn&apos;t get a reply: {msg.error}</span>
            {onRetry && (
              <button className="btn btn-secondary btn-sm" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        ) : msg.pending && !msg.text ? (
          <div className="msg-text typing" aria-label="Typing">
            <span />
            <span />
            <span />
          </div>
        ) : (
          <div className="msg-text">{isYou ? msg.text : <RichText text={msg.text} />}</div>
        )}
      </div>
    </div>
  );
}

/** Scrolls to the bottom when content changes. */
export function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [dep]);
  return ref;
}

/* ---------- Composer ---------- */
export function Composer({
  disabled,
  onSend,
  placeholder = "Type something…",
  suggestion,
  maxLength = 1500,
}: {
  disabled?: boolean;
  onSend: (text: string) => void;
  placeholder?: string;
  suggestion?: string;
  maxLength?: number;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 160)}px`;
  }, [text]);

  useEffect(() => {
    if (!disabled) ref.current?.focus();
  }, [disabled]);

  const send = () => {
    const t = text.trim();
    if (!t || disabled) return;
    onSend(t);
    setText("");
  };

  return (
    <div className="composer-row">
      <textarea
        ref={ref}
        className="textarea"
        rows={1}
        value={text}
        maxLength={maxLength}
        placeholder={disabled ? "Wait for your turn…" : placeholder}
        disabled={disabled}
        onFocus={() => {
          if (!text && suggestion) setText(suggestion);
        }}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        aria-label="Your message"
      />
      <button className="btn btn-primary" onClick={send} disabled={disabled || !text.trim()}>
        Send
      </button>
    </div>
  );
}

/* ---------- Turn cue + round stepper ---------- */
export function TurnIndicator({ who, label }: { who: "you" | "agent" | "none"; label: string }) {
  return (
    <div className={`turn ${who}`} aria-live="polite">
      {who !== "none" && <span className="dot" />}
      {label}
    </div>
  );
}

export function RoundStepper({ round, finished, opponents }: { round: 1 | 2 | 3; finished?: boolean; opponents: number }) {
  return (
    <div className="stepper" aria-label="Debate rounds">
      {([1, 2, 3] as const).map((r) => (
        <div key={r} className={`seg ${finished || r < round ? "done" : r === round ? "active" : ""}`}>
          Round {r}: {ROUND_NAMES[r]}
          {r === round && !finished && <span className="turn-order">· {turnOrder(opponents, r)}</span>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Confirm modal ---------- */
export function Confirm({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="card modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="bottom-actions" style={{ marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={onCancel}>
            Keep going
          </button>
          <button className="btn btn-primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
