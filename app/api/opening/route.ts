import { NextResponse } from "next/server";
import { buildOpeningMessages } from "@/lib/prompts";
import { chatJSON, hasKey } from "@/lib/openrouter";
import { BAD_BODY, readJSON } from "@/lib/http";
import { normalizeDraft } from "@/lib/debate";
import type { AgentRequest } from "@/lib/types";

export const runtime = "nodejs";

/** Drafts the student's opening argument from what they said while brainstorming. */
export async function POST(req: Request) {
  if (!hasKey()) return NextResponse.json({ error: "OPENROUTER_API_KEY is not set on the server." }, { status: 503 });
  const body = await readJSON<AgentRequest>(req);
  if (!body) return NextResponse.json({ error: BAD_BODY }, { status: 400 });
  try {
    const said = body.transcript.filter((m) => m.speaker === "you").length;
    const raw = await chatJSON<unknown>(buildOpeningMessages(body), 400);
    return NextResponse.json(normalizeDraft(raw, body.ctx.topic?.positions.map((p) => p.name) ?? [], said));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "The draft couldn't be written." }, { status: 502 });
  }
}
