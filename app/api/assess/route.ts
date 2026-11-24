import { NextResponse } from "next/server";
import { buildAssessMessages } from "@/lib/prompts";
import { chatJSON, hasKey } from "@/lib/openrouter";
import { BAD_BODY, readJSON } from "@/lib/http";
import type { AgentRequest, EvidencePoint, QuizResult, Summary } from "@/lib/types";

export const runtime = "nodejs";

const clamp = (n: unknown) => Math.min(4, Math.max(1, Math.round(Number(n) || 1)));

export async function POST(req: Request) {
  if (!hasKey()) return NextResponse.json({ error: "OPENROUTER_API_KEY is not set on the server." }, { status: 503 });
  const body = await readJSON<AgentRequest & { followup: AgentRequest["transcript"]; quizResults?: QuizResult[] }>(req);
  if (!body) return NextResponse.json({ error: BAD_BODY }, { status: 400 });
  try {
    const valid = new Set(body.ctx.slides.map((s) => s.n));
    const raw = await chatJSON<Partial<Summary>>(buildAssessMessages(body), 2000);
    const pts = (xs: unknown): EvidencePoint[] =>
      (Array.isArray(xs) ? xs : []).map((x: Partial<EvidencePoint>) => ({
        point: String(x.point ?? ""),
        quote: x.quote ? String(x.quote) : undefined,
        slides: (x.slides ?? []).map(Number).filter((n) => valid.has(n)),
      }));
    const summary: Summary = {
      understanding: String(raw.understanding ?? ""),
      strong: pts(raw.strong),
      missed: pts(raw.missed),
      improve: pts(raw.improve),
      rubric: {
        claim: clamp(raw.rubric?.claim),
        evidence: clamp(raw.rubric?.evidence),
        counterarguments: clamp(raw.rubric?.counterarguments),
        material: clamp(raw.rubric?.material),
      },
    };
    return NextResponse.json(summary);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Feedback could not be generated. Please retry." }, { status: 502 });
  }
}
