import { NextResponse } from "next/server";
import { buildQuizMessages, type QuizRequest } from "@/lib/prompts";
import { chatJSON, hasKey } from "@/lib/openrouter";
import { BAD_BODY, readJSON } from "@/lib/http";
import { normalizeQuiz, shuffleOptions } from "@/lib/quiz";

export const runtime = "nodejs";

/** Writes the post-debate multiple-choice quiz from the material and the debate. */
export async function POST(req: Request) {
  if (!hasKey()) return NextResponse.json({ error: "OPENROUTER_API_KEY is not set on the server." }, { status: 503 });
  const body = await readJSON<QuizRequest>(req);
  if (!body) return NextResponse.json({ error: BAD_BODY }, { status: 400 });
  try {
    const valid = new Set(body.ctx.slides.map((s) => s.n));
    const raw = await chatJSON<unknown>(buildQuizMessages(body), 2500);
    // Shuffle here so the correct option's position never depends on the model's habits.
    const questions = normalizeQuiz(raw, valid).map((q) => shuffleOptions(q));
    if (questions.length < 3) throw new Error(`Only ${questions.length} usable quiz questions`);
    return NextResponse.json({ questions });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "The quiz couldn't be written. Try again." }, { status: 502 });
  }
}
