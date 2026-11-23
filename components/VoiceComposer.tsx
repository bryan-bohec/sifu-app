"use client";

import { useEffect, useRef, useState } from "react";
import type { useVoice } from "@/lib/voice";

/**
 * Voice input: tap the mic, speak, tap again to stop. The transcript lands in an
 * editable box so the student can fix recognition mistakes before sending.
 */
export function VoiceComposer({
  voice,
  disabled,
  onSend,
  suggestion,
  maxLength = 1500,
}: {
  voice: ReturnType<typeof useVoice>;
  disabled?: boolean;
  onSend: (text: string) => void;
  suggestion?: string;
  maxLength?: number;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const { listening, listen, stopListening, error } = voice;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 160)}px`;
  }, [text]);

  // If the turn ends (e.g. agent starts) while recording, stop the mic.
  useEffect(() => {
    if (disabled && listening) stopListening();
  }, [disabled, listening, stopListening]);

  const send = () => {
    const t = text.trim();
    if (!t || disabled) return;
    if (listening) stopListening();
    onSend(t.slice(0, maxLength));
    setText("");
  };

  return (
    <>
      <div className="composer-row">
        <button
          type="button"
          className={`mic ${listening ? "on" : ""}`}
          disabled={disabled}
          onClick={() => (listening ? stopListening() : listen((t) => setText(t.slice(0, maxLength)), text))}
          aria-label={listening ? "Stop recording" : "Start speaking"}
          aria-pressed={listening}
          title={listening ? "Stop recording" : "Tap and speak your argument"}
        >
          {listening ? <span className="mic-stop" /> : <MicIcon />}
        </button>
        <textarea
          ref={ref}
          className="textarea"
          rows={1}
          value={text}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={
            disabled ? "Wait for your turn…" : listening ? "Listening… speak your argument" : "Tap the mic and speak — or type here"
          }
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
      {error && <div className="voice-error">{error}</div>}
    </>
  );
}

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
      <line x1="12" y1="18" x2="12" y2="22" />
    </svg>
  );
}
