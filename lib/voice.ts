"use client";

// Voice debate mode using the browser Web Speech API:
// - speechSynthesis reads agent turns aloud (a distinct voice per agent)
// - SpeechRecognition transcribes the student's spoken argument
import { useCallback, useEffect, useRef, useState } from "react";
import type { Speaker } from "./types";

/* Minimal typings — SpeechRecognition is not in TypeScript's DOM lib. */
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function voiceSupport() {
  if (typeof window === "undefined") return { tts: false, stt: false };
  return { tts: "speechSynthesis" in window, stt: !!getRecognition() };
}

/** Text as it should be spoken: drop slide citations and markdown. */
export function speakable(text: string) {
  return text
    .replace(/\[(?:Slides?|Pages?|p\.)\s*[^\]]*\]/gi, "")
    .replace(/\*\*/g, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const VOICE_STYLE: Partial<Record<Speaker, { pitch: number; rate: number; slot: number }>> = {
  agentA: { pitch: 0.9, rate: 1.0, slot: 0 },
  agentB: { pitch: 1.15, rate: 1.05, slot: 1 },
  facilitator: { pitch: 1.0, rate: 1.0, slot: 2 },
  brainstorm: { pitch: 1.05, rate: 1.0, slot: 2 },
};

export function useVoice(lang = "en-US") {
  const [speaking, setSpeaking] = useState<Speaker | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const queue = useRef(0);
  const recog = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const voices = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => {
      const all = speechSynthesis.getVoices();
      const base = lang.split("-")[0];
      const match = all.filter((v) => v.lang.toLowerCase().startsWith(base));
      voices.current = match.length ? match : all;
    };
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      speechSynthesis.removeEventListener("voiceschanged", load);
      speechSynthesis.cancel();
      recog.current?.abort();
    };
  }, [lang]);

  // Watchdog: some browsers never fire onend (no voices, blocked audio). If the
  // synthesizer is idle, clear the speaking state so the student's turn unlocks.
  useEffect(() => {
    if (!speaking || !("speechSynthesis" in window)) return;
    let idleTicks = 0;
    const t = setInterval(() => {
      idleTicks = speechSynthesis.speaking || speechSynthesis.pending ? 0 : idleTicks + 1;
      if (idleTicks >= 3) {
        queue.current = 0;
        setSpeaking(null);
      }
    }, 500);
    return () => clearInterval(t);
  }, [speaking]);

  /** Queue a message; sentences are spoken one by one (avoids Chrome's long-utterance cut-off). */
  const speak = useCallback(
    (text: string, who: Speaker) => {
      if (!("speechSynthesis" in window)) return;
      const style = VOICE_STYLE[who] ?? { pitch: 1, rate: 1, slot: 0 };
      const vs = voices.current;
      const voice = vs.length ? vs[style.slot % vs.length] : undefined;
      const sentences = speakable(text).match(/[^.!?]+[.!?]*\s*/g) ?? [];
      for (const sentence of sentences) {
        if (!sentence.trim()) continue;
        const u = new SpeechSynthesisUtterance(sentence.trim());
        u.lang = lang;
        if (voice) u.voice = voice;
        u.pitch = style.pitch;
        u.rate = style.rate;
        queue.current++;
        u.onstart = () => setSpeaking(who);
        u.onend = u.onerror = () => {
          queue.current = Math.max(0, queue.current - 1);
          if (queue.current === 0) setSpeaking(null);
        };
        speechSynthesis.speak(u);
      }
      if (sentences.length) setSpeaking(who);
    },
    [lang],
  );

  const stopSpeaking = useCallback(() => {
    queue.current = 0;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    setSpeaking(null);
  }, []);

  /** Start listening; `onText` receives the full transcript so far (final + interim). */
  const listen = useCallback(
    (onText: (t: string) => void, startWith = "") => {
      const Ctor = getRecognition();
      if (!Ctor) return setError("Speech recognition isn't supported in this browser. Try Chrome, Edge or Safari.");
      setError("");
      const r = new Ctor();
      r.lang = lang;
      r.continuous = true;
      r.interimResults = true;
      finalText.current = startWith ? startWith.trim() + " " : "";
      r.onresult = (e) => {
        let live = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) finalText.current += res[0].transcript.trim() + " ";
          else live += res[0].transcript;
        }
        setInterim(live);
        onText((finalText.current + live).trim());
      };
      r.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed")
          setError("Microphone access was blocked. Allow it in the browser's address bar, or type instead.");
        else if (e.error !== "no-speech" && e.error !== "aborted") setError(`Voice input error: ${e.error}`);
      };
      r.onend = () => {
        setListening(false);
        setInterim("");
        onText(finalText.current.trim());
      };
      recog.current = r;
      r.start();
      setListening(true);
    },
    [lang],
  );

  const stopListening = useCallback(() => recog.current?.stop(), []);

  return { speak, stopSpeaking, speaking, listen, stopListening, listening, interim, error };
}
