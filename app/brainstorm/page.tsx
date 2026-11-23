"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Composer, MessageCard, PageHead, TurnIndicator, useAutoScroll } from "@/components/ui";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { MAX_BRAINSTORM_TURNS, MAX_STUDENT_CHARS } from "@/lib/controller";
import { DEMO_BRAINSTORM } from "@/lib/demo";

const DEMO_DONE = "That's the end of the scripted brainstorm. Click Choose my side to pick the position you will defend.";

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
    if (!session || busy || !needsReply) return;
    if (session.stage !== "brainstorm") update((s) => ({ ...s, stage: "brainstorm" }));
    run({
      speaker: "brainstorm",
      request: session.demo
        ? null
        : { role: "brainstorm", ctx: agentContext(session), transcript: clean(session.brainstorm) },
      demoText: DEMO_BRAINSTORM.agent[agentCount] ?? DEMO_DONE,
    });
  }, [session, busy, needsReply, agentCount, run, update]);

  if (!session) return null;
  const waiting = busy || needsReply || !!last?.error;
  const limitReached = agentCount > MAX_BRAINSTORM_TURNS;

  const send = (text: string) =>
    update((s) => ({ ...s, brainstorm: [...s.brainstorm, { id: newId(), speaker: "you", text }] }));

  const chooseSide = () => {
    update((s) => ({ ...s, stage: "position" }));
    router.push("/position");
  };

  return (
    <main className="page chat-page" id="main">
      <PageHead
        question
        title={session.topic!.question}
        sub="Think it through with the brainstorm agent. No sides yet: say what you believe and why."
      >
        <button className={`btn ${limitReached || youCount >= 2 ? "btn-primary" : "btn-secondary"}`} onClick={chooseSide}>
          Choose my side
        </button>
      </PageHead>

      <div className="chat-sheet">
        <div className="transcript" ref={scroller}>
          {msgs.map((m) => (
            <MessageCard key={m.id} msg={m} onRetry={() => retry(m.id)} />
          ))}
        </div>

        <div className="composer">
          <TurnIndicator
            who={waiting ? "agent" : limitReached ? "none" : "you"}
            label={waiting ? "The brainstorm agent is answering" : limitReached ? "That's plenty of preparation." : "Your turn"}
            detail={
              waiting
                ? undefined
                : limitReached
                  ? "Choose your side to start the debate."
                  : "Share what you think and why. Choose your side whenever you're ready."
            }
          />
          <Composer
            disabled={waiting || limitReached}
            onSend={send}
            maxLength={MAX_STUDENT_CHARS}
            placeholder="Write what you think"
            waitingText={limitReached ? "Brainstorm finished" : "Wait for your turn"}
            suggestion={session.demo ? DEMO_BRAINSTORM.you[youCount] : undefined}
          />
        </div>
      </div>
    </main>
  );
}
