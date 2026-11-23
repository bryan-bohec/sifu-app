"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Composer, Confirm, MessageCard, PageHead, RoundStepper, TurnIndicator, useAutoScroll } from "@/components/ui";
import { VoiceComposer } from "@/components/VoiceComposer";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { debateSchedule, MAX_STUDENT_CHARS, ROUND_NAMES } from "@/lib/controller";
import { useVoice } from "@/lib/voice";
import { DEMO_DEBATE } from "@/lib/demo";

export default function DebatePage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.position && !!s.opponents?.length);
  const { run, retry, busy } = useAgentRunner("debate");
  const voice = useVoice();
  const { speak } = voice;
  const [confirming, setConfirming] = useState(false);
  const msgs = session?.debate ?? [];
  const scroller = useAutoScroll(msgs);

  const opponents = session?.opponents ?? [];
  const schedule = debateSchedule(opponents.length);
  const voiceMode = session?.debateMode === "voice";
  const step = session?.debateStep ?? 0;
  const turn = schedule[step];
  const finished = !turn;
  const hasError = msgs.some((m) => m.error);
  const agentTurn = !!turn && turn.speaker !== "you";

  useEffect(() => {
    if (!session || busy || !agentTurn || hasError) return;
    if (session.stage !== "debate") update((s) => ({ ...s, stage: "debate" }));
    run({
      speaker: turn.speaker,
      round: turn.round,
      request: session.demo
        ? null
        : {
            role: turn.speaker as "agentA" | "agentB",
            ctx: agentContext(session),
            transcript: clean(session.debate),
            round: turn.round,
          },
      demoText: DEMO_DEBATE[step],
      after: (s) => ({ ...s, debateStep: s.debateStep + 1 }),
    });
  }, [session, busy, agentTurn, hasError, turn, step, run, update]);

  // Voice mode: read each completed agent turn aloud, once. Messages that already
  // existed when the page opened (e.g. after a reload) are not replayed.
  const spoken = useRef<Set<string> | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  useEffect(() => {
    if (!session) return;
    if (!spoken.current) {
      spoken.current = new Set(session.debate.filter((m) => !m.pending).map((m) => m.id));
      return;
    }
    if (!voiceMode) return;
    for (const m of session.debate) {
      if (m.speaker === "you" || m.pending || m.error || spoken.current.has(m.id)) continue;
      spoken.current.add(m.id);
      speak(m.text, m.speaker);
      setSpeakingId(m.id);
    }
  }, [session, voiceMode, speak]);
  useEffect(() => {
    if (!voice.speaking) setSpeakingId(null);
  }, [voice.speaking]);

  // After the final round the reflection opens automatically (once any speech has finished).
  useEffect(() => {
    if (!finished || !session || voice.speaking) return;
    const t = setTimeout(() => goReflect(), 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, voice.speaking]);

  if (!session) return null;
  const round = (turn?.round ?? 3) as 1 | 2 | 3;
  const oneOnOne = opponents.length === 1;

  function goReflect() {
    voice.stopSpeaking();
    update((s) => ({ ...s, stage: "followup" }));
    router.push("/followup");
  }

  const send = (text: string) =>
    update((s) => ({
      ...s,
      debate: [...s.debate, { id: newId(), speaker: "you", text, round: schedule[s.debateStep]?.round }],
      debateStep: s.debateStep + 1,
    }));

  const nameOf = (sp: string) =>
    sp === "agentA"
      ? `${oneOnOne ? "Debate Agent" : "Debate Agent A"} (${opponents[0]?.name})`
      : `Debate Agent B (${opponents[1]?.name})`;
  const next = schedule[step + 1];
  const speakingNow = voiceMode && !!voice.speaking;

  const cue = finished
    ? { who: "none" as const, label: "Debate complete — opening your follow-up questions…" }
    : hasError
      ? { who: "none" as const, label: "A reply failed. Use Retry on the message to continue." }
      : agentTurn
        ? { who: "agent" as const, label: `${nameOf(turn.speaker)} is responding…` }
        : speakingNow
          ? { who: "agent" as const, label: `${nameOf(voice.speaking!)} is speaking — your turn is next.` }
          : {
              who: "you" as const,
              label: `Your turn — ${voiceMode ? "tap the mic and " : ""}${
                round === 1
                  ? `state your opening argument for ${session.position!.name}.`
                  : round === 2
                    ? "answer the challenge above."
                    : "give your final argument: keep, qualify or revise your position."
              }${next ? ` Next: ${nameOf(next.speaker)}.` : " This is the last turn."}`,
            };

  const inputDisabled = finished || agentTurn || busy || hasError || speakingNow;

  return (
    <main className="page chat-page">
      <PageHead title="Debate" sub={`Topic: ${session.topic!.question}`} />
      <div className="chat-meta">
        <span className="your-position">
          Your position: {session.position!.name}
          <span className="muted" style={{ fontWeight: 400 }}>
            {" "}
            vs {opponents.map((o) => o.name).join(" & ")}
          </span>
        </span>
        <div className="page-actions">
          {voiceMode && (
            <span className="voice-badge">
              🎙️ Voice mode
              {voice.speaking && (
                <button className="btn-link" style={{ marginLeft: 8 }} onClick={voice.stopSpeaking}>
                  Skip audio
                </button>
              )}
            </span>
          )}
          <span className="round-label">{finished ? "Debate complete" : `Round ${round}: ${ROUND_NAMES[round]}`}</span>
          <button className="btn btn-primary" onClick={() => (finished ? goReflect() : setConfirming(true))}>
            End debate
          </button>
        </div>
      </div>
      <RoundStepper round={round} finished={finished} opponents={opponents.length} />

      <div className="messages" ref={scroller}>
        {msgs.map((m, i) => (
          <Fragment key={m.id}>
            {m.round && m.round !== msgs[i - 1]?.round && (
              <div className="round-divider">
                Round {m.round}: {ROUND_NAMES[m.round as 1 | 2 | 3]}
              </div>
            )}
            <MessageCard msg={m} onRetry={() => retry(m.id)} highlight={speakingId === m.id} />
          </Fragment>
        ))}
      </div>

      <div className="composer">
        <TurnIndicator who={cue.who} label={cue.label} />
        {voiceMode ? (
          <VoiceComposer
            voice={voice}
            disabled={inputDisabled}
            onSend={send}
            maxLength={MAX_STUDENT_CHARS}
            suggestion={session.demo ? DEMO_DEBATE[step] : undefined}
          />
        ) : (
          <Composer
            disabled={inputDisabled}
            onSend={send}
            maxLength={MAX_STUDENT_CHARS}
            placeholder="Type your argument…"
            suggestion={session.demo ? DEMO_DEBATE[step] : undefined}
          />
        )}
      </div>

      {confirming && (
        <Confirm
          title="End the debate early?"
          body={`You're in Round ${round} of 3. Your feedback will only cover the arguments made so far.`}
          confirmLabel="End debate"
          onCancel={() => setConfirming(false)}
          onConfirm={goReflect}
        />
      )}
    </main>
  );
}
