"use client";

import { useEffect, useState } from "react";
import type { useVoice } from "@/lib/voice";
import { ComposerBox } from "./ui";
import { Icon } from "./icons";

/**
 * Voice input: tap Speak, talk, tap Stop. The transcript lands in the editable box
 * so the student can fix recognition mistakes before sending.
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
  const { listening, listen, stopListening, error } = voice;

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

  const mic = (
    <button
      type="button"
      className={`mic-btn${listening ? " on" : ""}`}
      disabled={disabled}
      onClick={() => (listening ? stopListening() : listen((t) => setText(t.slice(0, maxLength)), text))}
      aria-pressed={listening}
      title={listening ? "Stop recording" : "Speak your argument"}
    >
      {listening ? <span className="mic-stop" aria-hidden /> : <Icon name="mic" size={18} />}
      {listening ? "Stop" : "Speak"}
    </button>
  );

  return (
    <>
      <ComposerBox
        text={text}
        setText={setText}
        onSubmit={send}
        disabled={disabled}
        placeholder={disabled ? waitingText : listening ? "Listening. Speak your argument" : "Tap Speak and talk, or type here"}
        suggestion={suggestion}
        maxLength={maxLength}
        tools={mic}
      />
      {error && (
        <p className="voice-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
