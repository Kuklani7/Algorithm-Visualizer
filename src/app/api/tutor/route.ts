import Anthropic from "@anthropic-ai/sdk";
import { RequestLimiter } from "@/tutor/limits";
import { describeStep, TUTOR_SYSTEM } from "@/tutor/prompt";
import { encodeEvent, TUTOR_LIMITS, tutorRequestSchema, type TutorEvent } from "@/tutor/protocol";

/**
 * Optional. Off unless AI_TUTOR=on and ANTHROPIC_API_KEY are set on the server. The key never
 * reaches the browser, and neither questions nor answers are logged or stored.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MODEL = process.env.AI_TUTOR_MODEL || "claude-opus-5-6";
const MAX_TOKENS = 4000;
const TIMEOUT = 50_000;
const daily = Number(process.env.AI_TUTOR_DAILY_LIMIT);
const limiter = new RequestLimiter({
  perWindow: 8,
  windowMs: 5 * 60_000,
  perDay: Number.isInteger(daily) && daily > 0 ? daily : 200,
});

const refuse = (status: number, message: string, headers: Record<string, string> = {}) =>
  Response.json({ type: "problem", message } satisfies TutorEvent, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });

/** Other websites must not spend this site's budget through their visitors. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return (
    origin !== null &&
    URL.canParse(origin) &&
    new URL(origin).host ===
      (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))
  );
}

async function readBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > TUTOR_LIMITS.body) return null;
  const text = await request.text();
  if (text.length > TUTOR_LIMITS.body) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function problemOf(error: unknown): string {
  if (error instanceof Anthropic.APIUserAbortError) return "The answer took too long. Try again.";
  if (error instanceof Anthropic.AuthenticationError)
    return "The tutor is not set up correctly on this site.";
  if (error instanceof Anthropic.RateLimitError) return "The tutor is busy. Try again in a minute.";
  if (error instanceof Anthropic.APIConnectionError) return "The tutor cannot be reached.";
  return "The tutor could not answer. Try again.";
}

export async function POST(request: Request): Promise<Response> {
  if (process.env.AI_TUTOR !== "on" || !process.env.ANTHROPIC_API_KEY)
    return refuse(404, "The tutor is not available on this site.");
  if (!isSameOrigin(request)) return refuse(403, "Requests from other sites are not accepted.");
  const parsed = tutorRequestSchema.safeParse(await readBody(request));
  if (!parsed.success) return refuse(400, "This question could not be read.");
  const question = parsed.data;
  const code = process.env.AI_TUTOR_ACCESS_CODE;
  if (code && question.accessCode !== code)
    return refuse(401, "Enter the access code you were given.");
  const who = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const wait = limiter.take(who);
  if (wait > 0)
    return refuse(
      429,
      `You have reached the limit. Try again in ${wait < 120 ? `${wait} seconds` : `${Math.ceil(wait / 60)} minutes`}.`,
      { "Retry-After": String(wait) },
    );

  const context = await describeStep(question);
  const messages: Anthropic.Beta.BetaMessageParam[] = question.messages.map((m, i) => ({
    role: m.role === "user" ? "user" : "assistant",
    content: i === 0 ? `${context}\n\n${m.text}` : m.text,
  }));
  const abort = new AbortController();
  // Ends the request, and its cost, when the student cancels or leaves.
  request.signal.addEventListener("abort", () => abort.abort());
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: TutorEvent) => controller.enqueue(encoder.encode(encodeEvent(event)));
      try {
        const stream = new Anthropic({ maxRetries: 1 }).beta.messages.stream(
          {
            model: MODEL,
            max_tokens: MAX_TOKENS,
            output_config: { effort: "low" },
            system: TUTOR_SYSTEM,
            messages,
            // A question that a safety check declines by mistake goes to another model.
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
          },
          { signal: abort.signal },
        );
        for await (const event of stream)
          if (event.type === "content_block_delta" && event.delta.type === "text_delta")
            send({ type: "text", text: event.delta.text });
        const { stop_reason } = await stream.finalMessage();
        if (stop_reason === "refusal")
          send({ type: "problem", message: "The tutor cannot answer this question." });
        else send({ type: "end", isCut: stop_reason === "max_tokens" });
      } catch (error) {
        if (!request.signal.aborted) send({ type: "problem", message: problemOf(error) });
      } finally {
        clearTimeout(timer);
        try {
          controller.close();
        } catch {
          // The browser has already left.
        }
      }
    },
    cancel: () => abort.abort(),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
