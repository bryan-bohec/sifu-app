"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Composer,
  Confirm,
  MessageCard,
  PageHead,
  RoundTracker,
  speakerInfo,
  TurnIndicator,
  useAutoScroll,
} from "@/components/ui";
import { VoiceComposer } from "@/components/VoiceComposer";
import { Icon } from "@/components/icons";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { debateSchedule, isLegacyDebate, MAX_STUDENT_CHARS, ROUND_NAMES } from "@/lib/controller";
import { useVoice } from "@/lib/voice";
import { DEMO_DEBATE } from "@/lib/demo";
import type { Speaker } from "@/lib/types";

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
  const legacy = isLegacyDebate(msgs);
  const schedule = debateSchedule(opponents.length, legacy);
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

  const nameOf = (sp: Speaker) => speakerInfo(sp, session).name;
  const next = schedule[step + 1];
  const speakingNow = voiceMode && !!voice.speaking;
  const you = speakerInfo("you", session);
  const task =
    round === 1
      ? `state your opening argument for ${session.position!.name}.`
      : round === 2
        ? msgs.some((m) => m.speaker === "you" && m.round === 2) || legacy
          ? "answer the challenge above."
          : "pick one point above that you disagree with, and answer it."
        : "give your final argument: keep, qualify or revise your position.";
  const instruction = voiceMode ? `Tap the mic and ${task}` : task[0].toUpperCase() + task.slice(1);

  const cue: { who: "you" | "agent" | "none"; label: string; detail?: string } = finished
    ? { who: "none", label: "The debate is over.", detail: "Opening your follow-up questions." }
    : hasError
      ? { who: "none", label: "A reply didn't arrive.", detail: "Use Try again on that message to continue." }
      : agentTurn
        ? { who: "agent", label: `${nameOf(turn.speaker)} is answering` }
        : speakingNow
          ? { who: "agent", label: `${nameOf(voice.speaking!)} is speaking`, detail: "Your turn comes next." }
          : {
              who: "you",
              label: "Your turn",
              detail: `${instruction} ${next ? `${nameOf(next.speaker)} answers next.` : "This is the last turn."}`,
            };

  const inputDisabled = finished || agentTurn || busy || hasError || speakingNow;

  return (
    <main className="page chat-page" id="main">
      <PageHead question title={session.topic!.question}>
        {finished ? (
          <button className="btn btn-primary" onClick={goReflect}>
            Go to follow-up questions
          </button>
        ) : (
          <button className="btn btn-quiet" onClick={() => setConfirming(true)}>
            End debate early
          </button>
        )}
      </PageHead>

      <div className="chat-bar">
        <ul className="sides" aria-label="Who is debating">
          <li className="side you">
            <Avatar info={you} small />
            <span className="side-name">{session.position!.name}</span>
            <span className="side-role">You</span>
          </li>
          <li className="vs" aria-hidden>
            vs
          </li>
          {opponents.map((o, i) => {
            const info = speakerInfo(i === 0 ? "agentA" : "agentB", session);
            return (
              <li key={o.name} className={`side ${info.tone}`}>
                <Avatar info={info} small />
                <span className="side-name">{o.name}</span>
                <span className="side-role">{info.role}</span>
              </li>
            );
          })}
        </ul>
        {voiceMode && (
          <span className="voice-badge">
            <Icon name="mic" size={18} />
            Voice debate
            {voice.speaking && (
              <button className="btn btn-quiet btn-sm" onClick={voice.stopSpeaking}>
                <Icon name="volumeOff" size={16} />
                Skip audio
              </button>
            )}
          </span>
        )}
      </div>

      <div className="chat-sheet">
        <RoundTracker schedule={schedule} step={step} />
        <div className="transcript" ref={scroller}>
          {msgs.map((m, i) => (
            <Fragment key={m.id}>
              {m.round && m.round !== msgs[i - 1]?.round && (
                <p className="round-divider">
                  Round {m.round}: {ROUND_NAMES[m.round as 1 | 2 | 3]}
                </p>
              )}
              <MessageCard msg={m} onRetry={() => retry(m.id)} highlight={speakingId === m.id} />
            </Fragment>
          ))}
        </div>

        <div className="composer">
          <TurnIndicator who={cue.who} label={cue.label} detail={cue.detail} />
          {finished ? null : voiceMode ? (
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
              placeholder="Write your argument"
              suggestion={session.demo ? DEMO_DEBATE[step] : undefined}
            />
          )}
        </div>
      </div>

      {confirming && (
        <Confirm
          title="End the debate now?"
          body={`You're in round ${round} of 3. Your feedback will only cover the arguments you've made so far.`}
          confirmLabel="End debate"
          cancelLabel="Keep debating"
          onCancel={() => setConfirming(false)}
          onConfirm={goReflect}
        />
      )}
    </main>
  );
}
