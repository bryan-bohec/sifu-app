"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Composer, MessageCard, PageHead, TurnIndicator, useAutoScroll } from "@/components/ui";
import { agentContext, newId, useSession } from "@/lib/session";
import { clean, useAgentRunner, useGuard } from "@/lib/useAgentRunner";
import { MAX_BRAINSTORM_TURNS, MAX_STUDENT_CHARS } from "@/lib/controller";
import { DEMO_BRAINSTORM } from "@/lib/demo";

const DEMO_DONE = "That's the end of the scripted brainstorm. Click End discussion to choose the position you will defend.";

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

  return (
    <main className="page chat-page">
      <PageHead title="Discussion" sub={`Topic: ${session.topic!.question}`}>
        <button
          className="btn btn-secondary"
          onClick={() => {
            update((s) => ({ ...s, stage: "position" }));
            router.push("/position");
          }}
        >
          End discussion
        </button>
      </PageHead>

      <div className="messages" ref={scroller}>
        {msgs.map((m) => (
          <MessageCard key={m.id} msg={m} onRetry={() => retry(m.id)} />
        ))}
      </div>

      <div className="composer">
        <TurnIndicator
          who={waiting ? "agent" : limitReached ? "none" : "you"}
          label={
            waiting
              ? "Brainstorm Agent is responding…"
              : limitReached
                ? "You've explored this enough — click End discussion to choose your position."
                : "Your turn — share what you think and why. When you're ready, click End discussion."
          }
        />
        <Composer
          disabled={waiting || limitReached}
          onSend={send}
          maxLength={MAX_STUDENT_CHARS}
          suggestion={session.demo ? DEMO_BRAINSTORM.you[youCount] : undefined}
        />
      </div>
    </main>
  );
}
