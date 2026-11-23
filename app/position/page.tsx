"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/ui";
import { SlideChips } from "@/components/Slides";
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
  const ok = !!pick && why.trim().length >= MIN_REASON;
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
      ...(changed ? { debate: [], debateStep: 0, followup: [], followupStep: 0, summary: undefined } : {}),
    }));
    router.push("/debate");
  };

  return (
    <main className="page">
      <PageHead title="Choose a position" sub={`Topic: ${session.topic!.question}`} />

      <p className="position-prompt">Select the position you will defend.</p>
      <div className="positions" role="radiogroup" style={{ "--cols": positions.length } as React.CSSProperties}>
        {positions.map((p) => (
          <div className="position-opt" key={p.name}>
            <button
              role="radio"
              aria-checked={pick === p.name}
              className={`btn btn-primary ${pick && pick !== p.name ? "unselected" : ""}`}
              onClick={() => setChosen(p.name)}
            >
              {pick === p.name ? "✓ " : ""}
              {p.name}
            </button>
            <div className="summary">
              {p.summary} <SlideChips slides={p.slides} />
            </div>
          </div>
        ))}
      </div>

      {pick && (
        <div className="reason">
          <label className="field-label" htmlFor="reason">
            In your own words: why do you hold this position?
          </label>
          <textarea
            id="reason"
            className="textarea"
            rows={3}
            maxLength={600}
            value={why}
            placeholder="State your position and at least one reason for it…"
            onFocus={() => session.demo && !why && setReason(DEMO_REASON)}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="hint">
            You&apos;ll defend this against {opponentNames.join(" and ")}
            {opponentNames.length === 1 ? " in a one-on-one debate" : ""}. Writing your reason first lets you check
            later whether the debate changed it.
          </div>

          <span className="field-label" style={{ marginTop: 28 }}>
            How do you want to debate?
          </span>
          <div className="mode-pick" role="radiogroup" aria-label="Debate mode">
            <button
              type="button"
              role="radio"
              aria-checked={debateMode === "chat"}
              className={`card mode-opt ${debateMode === "chat" ? "selected" : ""}`}
              onClick={() => setMode("chat")}
            >
              <strong>💬 Chat</strong>
              <span>Type your arguments and read the replies.</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={debateMode === "voice"}
              className={`card mode-opt ${debateMode === "voice" ? "selected" : ""}`}
              onClick={() => voiceOk && setMode("voice")}
              disabled={!voiceOk}
            >
              <strong>🎙️ Voice</strong>
              <span>
                {voiceOk
                  ? "Speak your arguments; the agents answer out loud. Transcripts stay on screen."
                  : "Not supported in this browser — use Chrome, Edge or Safari."}
              </span>
            </button>
          </div>
        </div>
      )}

      <div className="bottom-actions" style={{ maxWidth: 640, margin: "28px auto 0" }}>
        <button className="btn btn-primary" disabled={!ok} onClick={start}>
          Start debate →
        </button>
      </div>
    </main>
  );
}
