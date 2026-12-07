"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Composer, MessageCard, PageHead, StepTracker, TurnIndicator, useAutoScroll } from "@/components/ui";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { BRAINSTORM_STEPS, MAX_BRAINSTORM_TURNS, MAX_STUDENT_CHARS } from "@/lib/controller";
import { furthest } from "@/lib/flow";
import { DEMO_BRAINSTORM } from "@/lib/demo";

const DEMO_DONE = "That's the end of the scripted brainstorm. You're ready: choose your side.";

export default function BrainstormPage() {
  const router = useRouter();
  const { update } = useSession();
  const session = useGuard((s) => !!s.topic);
  const { run, retry, busy } = useAgentRunner("brainstorm");
  const msgs = session?.brainstorm ?? [];
  const scroller = useAutoScroll(msgs);

  const last = msgs[msgs.length - 1];
  const agentCount = msgs.filter((m) => m.speaker === "brainstorm").length;
  const youCount = msgs.filter((m) => m.speaker === "you").length;
  const needsReply = !last || (last.speaker === "you" && agentCount <= MAX_BRAINSTORM_TURNS);

  useEffect(() => {
    if (!session || busy || !needsReply || session.debate.length) return;
    run({
      speaker: "brainstorm",
      request: session.demo
        ? null
        : { role: "brainstorm", ctx: agentContext(session), transcript: clean(session.brainstorm) },
      demoText: DEMO_BRAINSTORM.agent[agentCount] ?? DEMO_DONE,
    });
  }, [session, busy, needsReply, agentCount, run]);

  if (!session) return null;
  const locked = session.debate.length > 0; // the debate was built on this, so it can only be reread
  const waiting = busy || needsReply || !!last?.error;
  const limitReached = agentCount > MAX_BRAINSTORM_TURNS;

  const send = (text: string) =>
    update((s) => ({ ...s, brainstorm: [...s.brainstorm, { id: newId(), speaker: "you", text }] }));

  const chooseSide = () => {
    update((s) => ({ ...s, stage: furthest(s.stage, "position") }));
    router.push("/position");
  };

  const ready = !waiting && youCount >= BRAINSTORM_STEPS.length;
  const prompts = [
    "Say which answer you lean towards, and why.",
    "Back it up with a slide, a reason or an example.",
    "Answer the objection above.",
  ];

  return (
    <main className="page chat-page" id="main">
      <PageHead
        question
        title={session.topic!.question}
        sub="Three quick steps to build your argument. What you say here becomes your opening in the debate."
      >
        {!ready && !locked && (
          <button className="btn btn-secondary" onClick={chooseSide}>
            Choose my side now
          </button>
        )}
      </PageHead>

      <div className="chat-sheet">
        <StepTracker label="Brainstorm steps" steps={BRAINSTORM_STEPS} done={youCount} />
        <div className="transcript" ref={scroller}>
          {msgs.map((m) => (
            <MessageCard key={m.id} msg={m} onRetry={() => retry(m.id)} />
          ))}
        </div>

        <div className="composer">
          {locked ? (
            <div className="ready">
              <TurnIndicator who="none" label="You've started the debate." detail="This is what you said while preparing." />
              <button className="btn btn-secondary" onClick={() => router.push("/position")}>
                See my side
              </button>
            </div>
          ) : ready ? (
            <div className="ready">
              <TurnIndicator
                who="you"
                label="You're ready"
                detail={limitReached ? "Choose your side to start the debate." : "Choose your side, or add something first."}
              />
              <button className="btn btn-primary" onClick={chooseSide}>
                Choose my side
              </button>
            </div>
          ) : (
            <TurnIndicator
              who={last?.error ? "none" : waiting ? "agent" : "you"}
              label={last?.error ? "A reply didn't arrive." : waiting ? "The brainstorm agent is answering" : "Your turn"}
              detail={last?.error ? "Use Try again on that message to continue." : waiting ? undefined : prompts[youCount]}
            />
          )}
          {!locked && !(ready && limitReached) && (
            <Composer
              disabled={waiting}
              onSend={send}
              maxLength={MAX_STUDENT_CHARS}
              placeholder={ready ? "Add something, if you like" : "Write what you think"}
              suggestion={session.demo ? DEMO_BRAINSTORM.you[youCount] : undefined}
            />
          )}
        </div>
      </div>
    </main>
  );
}
