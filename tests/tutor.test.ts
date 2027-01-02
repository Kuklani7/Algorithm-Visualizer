import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RequestLimiter } from "@/tutor/limits";
import { encodeEvent, readEvents, tutorRequestSchema, type TutorEvent } from "@/tutor/protocol";

const calls = vi.hoisted(() => ({ requests: [] as unknown[], behavior: "answer" }));
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {}
  class APIUserAbortError extends APIError {}
  class AuthenticationError extends APIError {}
  class RateLimitError extends APIError {}
  class APIConnectionError extends APIError {}
  class Anthropic {
    static APIUserAbortError = APIUserAbortError;
    static AuthenticationError = AuthenticationError;
    static RateLimitError = RateLimitError;
    static APIConnectionError = APIConnectionError;
    beta = {
      messages: {
        stream: (request: unknown) => {
          calls.requests.push(request);
          return {
            async *[Symbol.asyncIterator]() {
              if (calls.behavior === "key") throw new AuthenticationError("sk-ant-secret");
              for (const text of ["Because B ", "is first."])
                yield { type: "content_block_delta", delta: { type: "text_delta", text } };
            },
            finalMessage: () =>
              Promise.resolve({
                stop_reason: calls.behavior === "refusal" ? "refusal" : "end_turn",
              }),
          };
        },
      },
    };
  }
  return { default: Anthropic };
});

const body = (patch = {}) => ({
  algorithm: "bfs",
  input: "A B",
  step: { number: 2, total: 9, op: "Dequeue", text: "Takes B.", variables: "u = B" },
  messages: [{ role: "user", text: "Why B?" }],
  ...patch,
});
let address = 0;
const request = (data: unknown, headers: Record<string, string> = {}) =>
  new Request("https://site.test/api/tutor", {
    method: "POST",
    body: typeof data === "string" ? data : JSON.stringify(data),
    headers: {
      host: "site.test",
      origin: "https://site.test",
      "x-forwarded-for": `10.0.0.${++address}`,
      ...headers,
    },
  });
async function collect(response: Response): Promise<TutorEvent[]> {
  const events: TutorEvent[] = [];
  if (response.body) for await (const e of readEvents(response.body)) events.push(e);
  return events;
}

describe("tutor route", () => {
  beforeEach(() => {
    calls.requests.length = 0;
    calls.behavior = "answer";
    vi.stubEnv("AI_TUTOR", "on");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-secret");
  });
  afterEach(() => vi.unstubAllEnvs());
  const post = async (r: Request) => (await import("@/app/api/tutor/route")).POST(r);

  it("is off by default, and needs both the switch and the key", async () => {
    vi.stubEnv("AI_TUTOR", "");
    expect((await post(request(body()))).status).toBe(404);
    vi.stubEnv("AI_TUTOR", "on");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await post(request(body()))).status).toBe(404);
    expect(calls.requests).toHaveLength(0);
  });
  it("streams an answer about the step", async () => {
    const events = await collect(await post(request(body())));
    expect(events).toEqual([
      { type: "text", text: "Because B " },
      { type: "text", text: "is first." },
      { type: "end", isCut: false },
    ]);
    const sent = JSON.stringify(calls.requests[0]);
    expect(sent).toContain("Breadth-First Search");
    expect(sent).toContain("Takes B.");
    expect(sent).toContain("Why B?");
  });
  it("refuses other origins, damaged and oversized requests", async () => {
    expect((await post(request(body(), { origin: "https://evil.test" }))).status).toBe(403);
    expect((await post(request("{"))).status).toBe(400);
    expect((await post(request(body({ algorithm: "nope" })))).status).toBe(400);
    expect((await post(request(body({ input: "x".repeat(50_000) })))).status).toBe(400);
    expect(calls.requests).toHaveLength(0);
  });
  it("asks for the access code when one is set", async () => {
    vi.stubEnv("AI_TUTOR_ACCESS_CODE", "maple");
    expect((await post(request(body()))).status).toBe(401);
    expect((await post(request(body({ accessCode: "maple" })))).status).toBe(200);
  });
  it("limits how often one address can ask", async () => {
    const headers = { "x-forwarded-for": "10.9.9.9" };
    const states: number[] = [];
    for (let i = 0; i < 9; i++) {
      const response = await post(request(body(), headers));
      states.push(response.status);
      await response.body?.cancel();
    }
    expect(states).toEqual([...Array<number>(8).fill(200), 429]);
  });
  it("never passes on details of an error", async () => {
    calls.behavior = "key";
    const events = await collect(await post(request(body())));
    expect(JSON.stringify(events)).not.toContain("sk-ant");
    expect(events.at(-1)?.type).toBe("problem");
    calls.behavior = "refusal";
    expect((await collect(await post(request(body())))).at(-1)?.type).toBe("problem");
  });
});

describe("tutor protocol", () => {
  it("wants questions and answers to alternate", () => {
    const messages = [
      { role: "user", text: "a" },
      { role: "user", text: "b" },
    ];
    expect(tutorRequestSchema.safeParse(body({ messages })).success).toBe(false);
  });
  it("puts events together that arrive in pieces", async () => {
    const bytes = new TextEncoder().encode(
      encodeEvent({ type: "text", text: "größer\n≤" }) + encodeEvent({ type: "end", isCut: true }),
    );
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < bytes.length; i += 3) c.enqueue(bytes.slice(i, i + 3));
        c.close();
      },
    });
    const events = await collect(new Response(stream));
    expect(events.map((e) => e.type)).toEqual(["text", "end"]);
  });
  it("frees a limit after its window and every day", () => {
    let now = Date.parse("2027-01-01T10:00:00Z");
    const limiter = new RequestLimiter({ perWindow: 1, windowMs: 1000, perDay: 2 }, () => now);
    expect(limiter.take("a")).toBe(0);
    expect(limiter.take("a")).toBe(1);
    now += 1001;
    expect(limiter.take("a")).toBe(0);
    expect(limiter.take("b")).toBeGreaterThan(3600);
    now += 86_400_000;
    expect(limiter.take("b")).toBe(0);
  });
});
