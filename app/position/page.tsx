"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Confirm, PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
import { Icon } from "@/components/icons";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useGuard } from "@/lib/useAgentRunner";
import { postJSON } from "@/lib/client";
import { MAX_OPENING, MIN_OPENING } from "@/lib/debate";
import { DEMO_DRAFT_TIP, DEMO_OPENING } from "@/lib/demo";
import { voiceSupport } from "@/lib/voice";
import type { Draft } from "@/lib/types";

export default function PositionPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.topic);
  const [chosen, setChosen] = useState<string | null>(null);
  const [mode, setMode] = useState<"chat" | "voice" | null>(null);
  const [voiceOk, setVoiceOk] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const asked = useRef(0);
  useEffect(() => {
    const v = voiceSupport();
    setVoiceOk(v.stt && v.tts);
  }, []);

  const said = session?.brainstorm.filter((m) => m.speaker === "you").length ?? 0;
  const started = !!session?.debate.length;
  const draft = session?.draft;

  // Draft the opening from the brainstorm, again only if the student has said more since.
  // If it fails, the box is simply empty and the student writes it.
  useEffect(() => {
    if (!session || started || !said || draft?.from === said || asked.current === said) return;
    asked.current = said;
    setDrafting(true);
    const job: Promise<Draft> = session.demo
      ? new Promise((r) => setTimeout(() => r({ side: "Epicurus", text: DEMO_OPENING, tip: DEMO_DRAFT_TIP, from: said }), 1200))
      : postJSON<Draft>("/api/opening", {
          role: "brainstorm",
          ctx: { ...agentContext(session), slides: [] },
          transcript: clean(session.brainstorm),
        });
    job
      .then((d) => update((s) => ({ ...s, draft: d })))
      .catch(() => {})
      .finally(() => setDrafting(false));
  }, [session, started, said, draft, update]);

  if (!session) return null;
  const positions = session.topic!.positions;
  const pick = chosen ?? session.position?.name ?? draft?.side ?? null;
  const opening = session.reason ?? draft?.text ?? "";
  const debateMode = mode ?? session.debateMode ?? "chat";
  const missing = Math.max(0, MIN_OPENING - opening.trim().length);
  const ok = !!pick && missing === 0;
  const opponentNames = positions.filter((p) => p.name !== pick).map((p) => p.name);
  const sameSide = started && session.position?.name === pick;

  const begin = () => {
    const position = positions.find((p) => p.name === pick)!;
    const text = opening.trim();
    update((s) => ({
      ...s,
      position,
      opponents: positions.filter((p) => p.name !== pick),
      reason: text,
      debateMode: debateMode === "voice" && voiceOk ? "voice" : "chat",
      stage: "debate",
      // The opening is the student's first turn, so the debaters answer it right away.
      debate: [{ id: newId(), speaker: "you", text, round: 1 }],
      debateStep: 1,
      followup: [],
      followupStep: 0,
      quiz: undefined,
      summary: undefined,
    }));
    router.push("/debate");
  };

  const hint = sameSide
    ? "This is how you opened the debate."
    : drafting
      ? "Putting together what you said in the brainstorm."
      : draft?.text && draft.side && draft.side !== pick
        ? `Your brainstorm leaned towards ${draft.side}, so rework this to argue for ${pick}.`
        : draft?.text
          ? "Put together from what you said. Edit it until it sounds like you: it opens the debate, so you won't type it again."
          : "Say what you believe and why, in two or three sentences. This opens the debate.";

  return (
    <main className="page" id="main">
      <PageHead question title={session.topic!.question} sub="Choose the side you'll defend. The other sides become your opponents." />

      <div
        className="side-grid"
        role="radiogroup"
        aria-label="Sides"
        style={{ "--cols": positions.length } as React.CSSProperties}
      >
        {positions.map((p) => {
          const checked = pick === p.name;
          return (
            <div
              key={p.name}
              role="radio"
              tabIndex={0}
              aria-checked={checked}
              className={`option side-option${checked ? " is-selected" : ""}`}
              onClick={() => setChosen(p.name)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setChosen(p.name))}
            >
              <span className="side-option-head">
                <span className="radio" aria-hidden />
                <span className="side-option-name">{p.name}</span>
              </span>
              {draft?.side === p.name && <span className="tag closest">Closest to what you said</span>}
              <span className="side-option-summary">{p.summary}</span>
              {p.slides.length > 0 && (
                <span onClick={(e) => e.stopPropagation()}>
                  <SlideChips slides={p.slides} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {pick && (
        <section className="sheet reason">
          <div className="field">
            <label className="field-label" htmlFor="opening">
              Your opening argument
            </label>
            <p className="hint" aria-live="polite">
              {hint} {!sameSide && `You'll face ${opponentNames.join(" and ")}.`}
            </p>
            <textarea
              id="opening"
              className="textarea"
              rows={4}
              maxLength={MAX_OPENING}
              value={opening}
              disabled={sameSide}
              placeholder={drafting ? "Writing your draft" : "I think... because..."}
              onFocus={() => session.demo && !opening && update((s) => ({ ...s, reason: DEMO_OPENING }))}
              onChange={(e) => update((s) => ({ ...s, reason: e.target.value }))}
              aria-describedby="opening-count"
            />
            {!sameSide && (
              <p className="count" id="opening-count">
                {missing > 0
                  ? drafting
                    ? ""
                    : `Write at least ${missing} more character${missing === 1 ? "" : "s"}.`
                  : draft?.tip && (
                      <>
                        <b>To make it stronger:</b> {draft.tip}
                      </>
                    )}
              </p>
            )}
          </div>

          <fieldset className="field fieldset">
            <legend className="field-label">How do you want to debate?</legend>
            <div className="mode-grid" role="radiogroup" aria-label="Debate mode">
              <button
                type="button"
                role="radio"
                aria-checked={debateMode === "chat"}
                className={`option mode-option${debateMode === "chat" ? " is-selected" : ""}`}
                onClick={() => setMode("chat")}
              >
                <span className="radio" aria-hidden />
                <Icon name="chat" size={22} />
                <span className="mode-option-text">
                  <strong>Type</strong>
                  <span>Write your arguments and read the replies.</span>
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={debateMode === "voice"}
                className={`option mode-option${debateMode === "voice" ? " is-selected" : ""}`}
                onClick={() => voiceOk && setMode("voice")}
                disabled={!voiceOk}
              >
                <span className="radio" aria-hidden />
                <Icon name="mic" size={22} />
                <span className="mode-option-text">
                  <strong>Speak</strong>
                  <span>
                    {voiceOk
                      ? "Say your arguments; the debaters answer out loud. The transcript stays on screen."
                      : "This browser can't do voice. Use Chrome, Edge or Safari."}
                  </span>
                </span>
              </button>
            </div>
          </fieldset>
        </section>
      )}

      <div className="page-footer">
        {sameSide ? (
          <button className="btn btn-primary" onClick={() => router.push("/debate")}>
            Back to the debate
          </button>
        ) : (
          <button className="btn btn-primary" disabled={!ok} onClick={() => (started ? setConfirming(true) : begin())}>
            {started ? `Restart as ${pick}` : "Start the debate"}
          </button>
        )}
      </div>

      {confirming && (
        <Confirm
          title={`Restart the debate as ${pick}?`}
          body="Switching sides clears your current debate, and any follow-up answers, quiz and feedback."
          confirmLabel="Restart"
          cancelLabel="Keep my side"
          onCancel={() => setConfirming(false)}
          onConfirm={begin}
        />
      )}
    </main>
  );
}
