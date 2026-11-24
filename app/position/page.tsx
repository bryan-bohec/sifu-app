"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
import { Icon } from "@/components/icons";
import { useSession } from "@/lib/session";
import { useGuard } from "@/lib/useAgentRunner";
import { DEMO_REASON } from "@/lib/demo";
import { voiceSupport } from "@/lib/voice";
import type { Position } from "@/lib/types";

const MIN_REASON = 20;

export default function PositionPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.topic);
  const [chosen, setChosen] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [mode, setMode] = useState<"chat" | "voice" | null>(null);
  const [voiceOk, setVoiceOk] = useState(false);
  useEffect(() => {
    const v = voiceSupport();
    setVoiceOk(v.stt && v.tts);
  }, []);

  if (!session) return null;
  const positions = session.topic!.positions;
  const pick = chosen ?? session.position?.name ?? null;
  const why = reason ?? session.reason ?? "";
  const debateMode = mode ?? session.debateMode ?? "chat";
  const missing = Math.max(0, MIN_REASON - why.trim().length);
  const ok = !!pick && missing === 0;
  const opponentNames = positions.filter((p) => p.name !== pick).map((p) => p.name);

  const start = () => {
    const position = positions.find((p) => p.name === pick)!;
    const others = positions.filter((p) => p.name !== pick) as Position[];
    const changed = session.position?.name !== position.name;
    update((s) => ({
      ...s,
      position,
      opponents: others,
      reason: why.trim(),
      debateMode: debateMode === "voice" && voiceOk ? "voice" : "chat",
      stage: "debate",
      ...(changed ? { debate: [], debateStep: 0, followup: [], followupStep: 0, quiz: undefined, summary: undefined } : {}),
    }));
    router.push("/debate");
  };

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
            <label className="field-label" htmlFor="reason">
              Why do you hold this position?
            </label>
            <p className="hint">
              You&apos;ll face {opponentNames.join(" and ")}
              {opponentNames.length === 1 ? " one on one" : ""}. Writing your reason now lets you check afterwards
              whether the debate changed your mind.
            </p>
            <textarea
              id="reason"
              className="textarea"
              rows={3}
              maxLength={600}
              value={why}
              placeholder="State your position and at least one reason for it"
              onFocus={() => session.demo && !why && setReason(DEMO_REASON)}
              onChange={(e) => setReason(e.target.value)}
              aria-describedby="reason-count"
            />
            <p className="count" id="reason-count">
              {missing > 0 ? `Write at least ${missing} more character${missing === 1 ? "" : "s"}.` : "Good to go."}
            </p>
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
        <button className="btn btn-primary" disabled={!ok} onClick={start}>
          Start the debate
        </button>
      </div>
    </main>
  );
}
