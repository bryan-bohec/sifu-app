"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Composer, Confirm, MessageCard, PageHead, TurnIndicator, useAutoScroll } from "@/components/ui";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { FOLLOWUP_SCHEDULE, MAX_STUDENT_CHARS } from "@/lib/controller";
import { furthest, isPast } from "@/lib/flow";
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
  const past = !!session && isPast(session.stage, "quiz"); // feedback is written: reread only
  const finished = !turn;
  const hasError = msgs.some((m) => m.error);
  const agentTurn = !!turn && turn.kind !== "answer";

  useEffect(() => {
    if (!session || past || busy || !agentTurn || hasError) return;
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
  }, [session, past, busy, agentTurn, hasError, turn, step, run]);

  if (!session) return null;

  const goQuiz = () => {
    update((s) => ({ ...s, stage: furthest(s.stage, "quiz") }));
    router.push("/quiz");
  };

  const send = (text: string) =>
    update((s) => ({
      ...s,
      followup: [...s.followup, { id: newId(), speaker: "you", text, round: FOLLOWUP_SCHEDULE[s.followupStep]?.q }],
      followupStep: s.followupStep + 1,
    }));

  const cue: { who: "you" | "agent" | "none"; label: string; detail?: string } = past && !finished
    ? { who: "none", label: "You skipped the rest of these questions." }
    : finished
    ? { who: "none", label: "Both questions answered.", detail: "Next, a short quiz on the material." }
    : hasError
      ? { who: "none", label: "A reply didn't arrive.", detail: "Use Try again on that message to continue." }
      : agentTurn
        ? {
            who: "agent",
            label: turn.kind === "question" ? `The facilitator is writing question ${turn.q}` : "The facilitator is reading your answer",
          }
        : {
            who: "you",
            label: "Your turn",
            detail: `Answer question ${turn.q} in your own words. Keeping your position is fine if you can explain why.`,
          };

  return (
    <main className="page chat-page" id="main">
      <PageHead
        question
        title={session.topic!.question}
        sub={`Two questions from the facilitator about your debate as ${session.position!.name}.`}
      >
        <button
          className={`btn ${finished || past ? "btn-primary" : "btn-quiet"}`}
          onClick={() => (finished || past ? goQuiz() : setConfirming(true))}
        >
          {past ? "Go to the quiz" : "Take the quiz"}
        </button>
      </PageHead>

      <div className="chat-sheet">
        <div className="transcript" ref={scroller}>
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
          <TurnIndicator who={cue.who} label={cue.label} detail={cue.detail} />
          {!finished && !past && (
            <Composer
              disabled={agentTurn || busy || hasError}
              onSend={send}
              maxLength={MAX_STUDENT_CHARS}
              placeholder="Write your answer"
              suggestion={session.demo ? DEMO_FOLLOWUP[step] : undefined}
            />
          )}
        </div>
      </div>

      {confirming && (
        <Confirm
          title="Skip the remaining questions?"
          body="Answering both questions gives the facilitator more to base your feedback on."
          confirmLabel="Go to the quiz"
          cancelLabel="Keep answering"
          onCancel={() => setConfirming(false)}
          onConfirm={goQuiz}
        />
      )}
    </main>
  );
}
