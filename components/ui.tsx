"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/session";
import { aheadOf, previousPage, progress } from "@/lib/flow";
import { ROUND_NAMES, type Turn } from "@/lib/controller";
import type { Msg, Session, Speaker } from "@/lib/types";
import { RichText } from "./Slides";
import { Icon, type IconName } from "./icons";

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

export function TopBar() {
  const { session } = useSession();
  const status = useStatus();
  const pathname = usePathname();
  const stage = session?.stage;
  const inFlow = pathname !== "/" && stage && stage !== "upload" && stage !== "analyze";
  const ahead = inFlow ? aheadOf(pathname, stage) : undefined;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" aria-label="SIFU home">
          <span className="brand-word">SIFU</span>
        </Link>
        {inFlow && (
          <ol className="flow" aria-label="Progress">
            {progress(pathname, stage).map((s, i) => {
              const inner = (
                <>
                  <span className="flow-num" aria-hidden>
                    {s.state === "done" ? <Icon name="check" size={14} /> : i + 1}
                  </span>
                  <span className="flow-label">{s.label}</span>
                </>
              );
              return (
                <li key={s.label} className={s.state} aria-current={s.state === "current" ? "step" : undefined}>
                  {s.href ? (
                    <Link href={s.href} className="flow-step" title={`Go to ${s.label}`}>
                      {inner}
                    </Link>
                  ) : (
                    <span className="flow-step">{inner}</span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {ahead ? (
          <Link href={ahead.route} className="btn btn-secondary btn-sm return">
            Return to {ahead.name}
            <Icon name="arrowRight" size={16} />
          </Link>
        ) : session?.demo && pathname !== "/" ? (
          <span className="status demo" title="A scripted scenario that runs without AI agents">
            Demo
          </span>
        ) : status ? (
          <span className={`status ${status.live ? "live" : ""}`} title={status.live ? status.model : undefined}>
            <span className="status-dot" aria-hidden />
            {status.live ? "AI agents on" : "AI agents off"}
          </span>
        ) : null}
      </div>
    </header>
  );
}

export function PageHead({
  title,
  sub,
  question,
  children,
}: {
  title: string;
  sub?: React.ReactNode;
  /** Set the title as the debate question (serif). */
  question?: boolean;
  children?: React.ReactNode;
}) {
  const back = previousPage(usePathname());
  return (
    <div className="page-head">
      <div className="page-head-text">
        {back && (
          <Link href={back.route} className="back-link">
            <Icon name="arrowLeft" size={15} />
            Back to {back.name}
          </Link>
        )}
        <h1 className={question ? "page-title is-question" : "page-title"}>{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

/* ---------- Speakers ---------- */
export type Tone = "you" | "a" | "b" | "guide";

type SpeakerInfo = { name: string; role?: string; letter?: string; icon?: IconName; tone: Tone };

export function speakerInfo(sp: Speaker, s: Session | null): SpeakerInfo {
  const solo = (s?.opponents?.length ?? 2) === 1;
  switch (sp) {
    case "you":
      return { name: "You", role: s?.position?.name, letter: "Y", tone: "you" };
    case "brainstorm":
      return { name: "Brainstorm agent", icon: "bulb", tone: "guide" };
    case "facilitator":
      return { name: "Facilitator", icon: "question", tone: "guide" };
    case "agentA":
      return { name: s?.opponents?.[0]?.name ?? "Opponent", role: solo ? "Opponent" : "Opponent A", letter: "A", tone: "a" };
    case "agentB":
      return { name: s?.opponents?.[1]?.name ?? "Opponent", role: "Opponent B", letter: "B", tone: "b" };
  }
}

export function Avatar({ info, small }: { info: SpeakerInfo; small?: boolean }) {
  return (
    <span className={`avatar ${info.tone}${small ? " sm" : ""}`} aria-hidden>
      {info.icon ? <Icon name={info.icon} size={small ? 14 : 17} /> : info.letter}
    </span>
  );
}

/* ---------- Messages ---------- */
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
    <article className={`msg ${info.tone}${isYou ? " is-you" : ""}${highlight ? " is-speaking" : ""}`}>
      <Avatar info={info} />
      <div className="msg-body">
        <header className="msg-head">
          <span className="msg-name">{info.name}</span>
          {info.role && <span className="msg-role">{info.role}</span>}
          {tag && <span className="msg-tag">{tag}</span>}
          {msg.stance && msg.stance !== "challenge" && (
            <span className="msg-tag agrees">
              <Icon name="check" size={13} />
              {msg.stance === "agree" ? "Agrees with you" : "Agrees in part"}
            </span>
          )}
          {highlight && <span className="msg-tag">Speaking</span>}
        </header>
        {msg.error ? (
          <div className="msg-error" role="alert">
            {msg.text ? <p className="msg-text">{msg.text}</p> : null}
            <p>
              <Icon name="alert" size={16} /> No reply came back: {msg.error}
            </p>
            {onRetry && (
              <button className="btn btn-secondary btn-sm" onClick={onRetry}>
                <Icon name="retry" size={16} />
                Try again
              </button>
            )}
          </div>
        ) : msg.pending && !msg.text ? (
          <div className="typing" aria-label={`${info.name} is writing`}>
            <span />
            <span />
            <span />
          </div>
        ) : (
          <div className="msg-text">{isYou ? msg.text : <RichText text={msg.text} />}</div>
        )}
      </div>
    </article>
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

/**
 * The message box shared by typed and voice debates: one panel holding the text,
 * optional tools (the mic), a keyboard hint, a character count near the limit,
 * and the send button.
 */
export function ComposerBox({
  text,
  setText,
  onSubmit,
  disabled,
  placeholder,
  suggestion,
  maxLength,
  tools,
}: {
  text: string;
  setText: (t: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder: string;
  suggestion?: string;
  maxLength: number;
  tools?: React.ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 200)}px`;
  }, [text]);

  useEffect(() => {
    if (!disabled) ref.current?.focus();
  }, [disabled]);

  const nearLimit = text.length >= maxLength * 0.8;

  return (
    <div
      className={`composer-field${disabled ? " is-disabled" : ""}`}
      // The panel reads as one input: a click on its empty parts (hint row, padding) keeps
      // the cursor in the text instead of dropping focus.
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest("button, textarea")) return;
        e.preventDefault();
        ref.current?.focus();
      }}
    >
      <textarea
        ref={ref}
        rows={1}
        value={text}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        onFocus={() => {
          if (!text && suggestion) setText(suggestion);
        }}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSubmit();
          }
        }}
        aria-label="Your message"
        aria-describedby="composer-hint"
      />
      <div className="composer-foot">
        {tools}
        <span className="composer-hint" id="composer-hint">
          {!disabled && (
            <>
              <kbd>Enter</kbd> sends, <kbd>Shift</kbd> + <kbd>Enter</kbd> adds a line
            </>
          )}
        </span>
        {nearLimit && (
          <span className="composer-count" aria-live="polite">
            {text.length} / {maxLength}
          </span>
        )}
        <button className="send-btn" onClick={onSubmit} disabled={disabled || !text.trim()}>
          Send
          <Icon name="send" size={18} />
        </button>
      </div>
    </div>
  );
}

export function Composer({
  disabled,
  onSend,
  placeholder = "Write your answer",
  waitingText = "Wait for your turn",
  suggestion,
  maxLength = 1500,
}: {
  disabled?: boolean;
  onSend: (text: string) => void;
  placeholder?: string;
  /** Placeholder while the input is disabled. */
  waitingText?: string;
  suggestion?: string;
  maxLength?: number;
}) {
  const [text, setText] = useState("");

  const send = () => {
    const t = text.trim();
    if (!t || disabled) return;
    onSend(t);
    setText("");
  };

  return (
    <ComposerBox
      text={text}
      setText={setText}
      onSubmit={send}
      disabled={disabled}
      placeholder={disabled ? waitingText : placeholder}
      suggestion={suggestion}
      maxLength={maxLength}
    />
  );
}

/* ---------- Turn cue + round tracker ---------- */
export function TurnIndicator({
  who,
  label,
  detail,
}: {
  who: "you" | "agent" | "none";
  label: string;
  detail?: string;
}) {
  return (
    <div className={`turn turn-${who}`} aria-live="polite">
      {who === "you" ? (
        <mark className="turn-mark" key={detail}>
          {label}
        </mark>
      ) : (
        <span className="turn-label">
          {who === "agent" && <span className="turn-pulse" aria-hidden />}
          {label}
        </span>
      )}
      {detail && <span className="turn-detail">{detail}</span>}
    </div>
  );
}

/** Three rounds; inside each, the speaking order with the current turn marked. */
export function RoundTracker({ schedule, step }: { schedule: Turn[]; step: number }) {
  const { session } = useSession();
  const now = schedule[step];
  const round = now?.round ?? 4;
  return (
    <ol className="rounds" aria-label="Debate rounds">
      {([1, 2, 3] as const).map((r) => {
        const state = r < round ? "done" : r === round ? "current" : "todo";
        const turns = schedule.map((t, i) => ({ ...t, i })).filter((t) => t.round === r);
        return (
          <li key={r} className={`round ${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="round-label">
              <span className="round-num">Round {r}</span>
              <span className="round-name">{ROUND_NAMES[r]}</span>
            </span>
            <span className="round-turns">
              {turns.map((t) => {
                const info = speakerInfo(t.speaker, session);
                const when = t.i < step ? "past" : t.i === step ? "now" : "next";
                return (
                  <span
                    key={t.i}
                    className={`turn-chip ${info.tone} ${when}`}
                    title={`${info.role ? `${info.name} (${info.role})` : info.name}${when === "now" ? ", speaking now" : ""}`}
                  >
                    {info.letter}
                  </span>
                );
              })}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A short sequence of steps, in the same strip as the debate rounds. */
export function StepTracker({ label, steps, done }: { label: string; steps: readonly string[]; done: number }) {
  return (
    <ol className="rounds" aria-label={label}>
      {steps.map((s, i) => (
        <li key={s} className={`round ${i < done ? "done" : i === done ? "current" : "todo"}`} aria-current={i === done ? "step" : undefined}>
          <span className="round-num">
            {i + 1}. {s}
          </span>
          {i < done && <Icon name="check" size={16} label="Done" />}
        </li>
      ))}
    </ol>
  );
}

/* ---------- Confirm dialog ---------- */
export function Confirm({
  title,
  body,
  confirmLabel,
  cancelLabel = "Keep going",
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="modal-title" className="modal-title">
          {title}
        </h2>
        <p className="modal-body">{body}</p>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onCancel} autoFocus>
            {cancelLabel}
          </button>
          <button className="btn btn-primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
