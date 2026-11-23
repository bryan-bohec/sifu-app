"use client";

import { useEffect, useRef, useState } from "react";
import type { useVoice } from "@/lib/voice";
import { Icon } from "./icons";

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
  waitingText = "Wait for your turn",
}: {
  voice: ReturnType<typeof useVoice>;
  disabled?: boolean;
  onSend: (text: string) => void;
  suggestion?: string;
  maxLength?: number;
  waitingText?: string;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const { listening, listen, stopListening, error } = voice;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 168)}px`;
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
          {listening ? <span className="mic-stop" /> : <Icon name="mic" size={22} />}
        </button>
        <textarea
          ref={ref}
          className="textarea"
          rows={1}
          value={text}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={disabled ? waitingText : listening ? "Listening. Speak your argument" : "Tap the mic and speak, or type here"}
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
      {error && (
        <p className="voice-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
