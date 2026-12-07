import { buildAgentMessages } from "@/lib/prompts";
import { hasKey, streamChat } from "@/lib/openrouter";
import { BAD_BODY, readJSON } from "@/lib/http";
import { DEBATE_MAX_TOKENS } from "@/lib/debate";
import type { AgentRequest } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!hasKey()) return new Response("OPENROUTER_API_KEY is not set on the server.", { status: 503 });
  const body = await readJSON<AgentRequest>(req);
  if (!body) return new Response(BAD_BODY, { status: 400 });
  const debater = body.role === "agentA" || body.role === "agentB";
  try {
    const stream = await streamChat(buildAgentMessages(body), {
      maxTokens: debater ? DEBATE_MAX_TOKENS : 300,
      temperature: debater ? 0.8 : 0.6,
      signal: req.signal,
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (e) {
    console.error(e);
    return new Response(e instanceof Error ? e.message : "Agent error", { status: 502 });
  }
}
