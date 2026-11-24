import { buildAgentMessages } from "@/lib/prompts";
import { hasKey, streamChat } from "@/lib/openrouter";
import { BAD_BODY, readJSON } from "@/lib/http";
import type { AgentRequest } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!hasKey()) return new Response("OPENROUTER_API_KEY is not set on the server.", { status: 503 });
  const body = await readJSON<AgentRequest>(req);
  if (!body) return new Response(BAD_BODY, { status: 400 });
  try {
    const stream = await streamChat(buildAgentMessages(body), {
      maxTokens: 300,
      temperature: body.role === "agentA" || body.role === "agentB" ? 0.8 : 0.6,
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
