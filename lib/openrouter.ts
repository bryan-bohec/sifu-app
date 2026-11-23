// Server-only helper for OpenRouter's OpenAI-compatible chat completions API.
const URL = "https://openrouter.ai/api/v1/chat/completions";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export const MODEL = process.env.OPENROUTER_MODEL || "anthropic/claude-sonnet-4.5";
export const hasKey = () => !!process.env.OPENROUTER_API_KEY;

function headers() {
  return {
    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
    "Content-Type": "application/json",
    "HTTP-Referer": process.env.OPENROUTER_REFERER || "http://localhost:3000",
    "X-Title": "SIFU Debate Learning",
  };
}

async function fail(res: Response): Promise<never> {
  let detail = "";
  try {
    const j = await res.json();
    detail = j?.error?.message ?? JSON.stringify(j);
  } catch {
    detail = await res.text().catch(() => "");
  }
  throw new Error(`OpenRouter ${res.status}: ${detail}`.slice(0, 500));
}

/** Streams plain text deltas as a ReadableStream<Uint8Array>. */
export async function streamChat(
  messages: ChatMessage[],
  opts: { maxTokens?: number; temperature?: number; signal?: AbortSignal } = {},
): Promise<ReadableStream<Uint8Array>> {
  const res = await fetch(URL, {
    method: "POST",
    headers: headers(),
    signal: opts.signal,
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      max_tokens: opts.maxTokens ?? 400,
      temperature: opts.temperature ?? 0.7,
    }),
  });
  if (!res.ok || !res.body) await fail(res);

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const reader = res.body!.getReader();
  let buffer = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += dec.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        let emitted = false;
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith("data:")) continue; // skips ": OPENROUTER PROCESSING" keep-alives
          const data = l.slice(5).trim();
          if (data === "[DONE]") {
            controller.close();
            return;
          }
          try {
            const j = JSON.parse(data);
            if (j.error) {
              controller.error(new Error(j.error.message ?? "Stream error"));
              return;
            }
            const delta = j.choices?.[0]?.delta?.content;
            if (delta) {
              controller.enqueue(enc.encode(delta));
              emitted = true;
            }
          } catch {
            /* partial / non-JSON line */
          }
        }
        if (emitted) return;
      }
    },
    cancel() {
      reader.cancel();
    },
  });
}

/** Non-streamed call that returns parsed JSON (tolerates ```json fences). */
export async function chatJSON<T>(messages: ChatMessage[], maxTokens = 2000): Promise<T> {
  const res = await fetch(URL, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.4,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) await fail(res);
  const j = await res.json();
  const content: string = j.choices?.[0]?.message?.content ?? "";
  return extractJSON<T>(content);
}

export function extractJSON<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("Model did not return JSON");
  return JSON.parse(raw.slice(start, end + 1)) as T;
}
