"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Composer, Confirm, MessageCard, PageHead, TurnIndicator, useAutoScroll } from "@/components/ui";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { FOLLOWUP_SCHEDULE, MAX_STUDENT_CHARS } from "@/lib/controller";
import { DEMO_FOLLOWUP } from "@/lib/demo";

export default function FollowupPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.position);
  const { run, retry, busy } = useAgentRunner("followup");
  const [confirming, setConfirming] = useState(false);
  const msgs = session?.followup ?? [];
  const scroller = useAutoScroll(msgs);

  const step = session?.followupStep ?? 0;
  const turn = FOLLOWUP_SCHEDULE[step];
  const finished = !turn;
  const hasError = msgs.some((m) => m.error);
  const agentTurn = !!turn && turn.kind !== "answer";

  useEffect(() => {
    if (!session || busy || !agentTurn || hasError) return;
    if (session.stage !== "followup") update((s) => ({ ...s, stage: "followup" }));
    run({
      speaker: "facilitator",
      round: turn.q,
      request: session.demo
        ? null
        : {
            role: turn.kind === "question" ? "facilitatorQuestion" : "facilitatorFeedback",
            ctx: agentContext(session),
            transcript: clean(session.followup),
            debateTranscript: clean(session.debate),
            questionNumber: turn.q,
          },
      demoText: DEMO_FOLLOWUP[step],
      after: (s) => ({ ...s, followupStep: s.followupStep + 1 }),
    });
  }, [session, busy, agentTurn, hasError, turn, step, run, update]);

  if (!session) return null;

  const goSummary = () => {
    update((s) => ({ ...s, stage: "summary" }));
    router.push("/summary");
  };

  const send = (text: string) =>
    update((s) => ({
      ...s,
      followup: [...s.followup, { id: newId(), speaker: "you", text, round: FOLLOWUP_SCHEDULE[s.followupStep]?.q }],
      followupStep: s.followupStep + 1,
    }));

  const cue = finished
    ? { who: "none" as const, label: "Reflection complete — click View summary to see your feedback." }
    : hasError
      ? { who: "none" as const, label: "A reply failed. Use Retry on the message to continue." }
      : agentTurn
        ? { who: "agent" as const, label: turn.kind === "question" ? `Facilitator Agent is preparing question ${turn.q}…` : "Facilitator Agent is reviewing your answer…" }
        : { who: "you" as const, label: `Your turn — answer question ${turn.q} in your own words. It's fine to keep your position if you can explain why.` };

  return (
    <main className="page chat-page">
      <PageHead title="Follow-up questions" sub="Facilitator Agent">
        <button
          className={`btn ${finished ? "btn-primary" : "btn-secondary"}`}
          onClick={() => (finished ? goSummary() : setConfirming(true))}
        >
          View summary
        </button>
      </PageHead>

      <div className="messages" ref={scroller}>
        {msgs.map((m, i) => (
          <MessageCard
            key={m.id}
            msg={m}
            onRetry={() => retry(m.id)}
            tag={m.speaker === "facilitator" && FOLLOWUP_SCHEDULE[i]?.kind === "question" ? `Question ${m.round}` : undefined}
          />
        ))}
      </div>

      <div className="composer">
        <TurnIndicator who={cue.who} label={cue.label} />
        <Composer
          disabled={finished || agentTurn || busy || hasError}
          onSend={send}
          maxLength={MAX_STUDENT_CHARS}
          placeholder="Type your answer…"
          suggestion={session.demo ? DEMO_FOLLOWUP[step] : undefined}
        />
      </div>

      {confirming && (
        <Confirm
          title="Skip the remaining questions?"
          body="Answering both follow-up questions gives the facilitator more evidence for your feedback."
          confirmLabel="View summary"
          onCancel={() => setConfirming(false)}
          onConfirm={goSummary}
        />
      )}
    </main>
  );
}
