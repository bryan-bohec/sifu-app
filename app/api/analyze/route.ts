import { NextResponse } from "next/server";
import { buildAnalyzeMessages } from "@/lib/prompts";
import { chatJSON, hasKey } from "@/lib/openrouter";
import { BAD_BODY, readJSON } from "@/lib/http";
import { rankTopics } from "@/lib/topics";
import type { Slide, SubjectType } from "@/lib/types";

export const runtime = "nodejs";

type Raw = {
  course?: string;
  subjectType?: SubjectType;
  topics?: unknown;
};

export async function POST(req: Request) {
  if (!hasKey()) return NextResponse.json({ error: "OPENROUTER_API_KEY is not set on the server." }, { status: 503 });
  const body = await readJSON<{ slides: Slide[]; fileName: string; customQuestion?: string }>(req);
  if (!body) return NextResponse.json({ error: BAD_BODY }, { status: 400 });
  try {
    const { slides, fileName, customQuestion } = body;
    const valid = new Set(slides.map((s) => s.n));

    const raw = await chatJSON<Raw>(buildAnalyzeMessages(slides, fileName, customQuestion), 2500);
    const topics = rankTopics(raw.topics, valid).map((t) => (customQuestion ? { ...t, importance: undefined, own: true } : t));
    if (!topics.length) throw new Error("No usable topics returned");
    return NextResponse.json({
      course: raw.course ?? "",
      subjectType: raw.subjectType === "fixed-answer" ? "fixed-answer" : "interpretive",
      topics,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: `The material could not be analysed. ${e instanceof Error ? e.message : ""}`.trim() },
      { status: 502 },
    );
  }
}
