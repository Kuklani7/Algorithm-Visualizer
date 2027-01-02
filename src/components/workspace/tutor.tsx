"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Square } from "lucide-react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import {
  readEvents,
  TUTOR_LIMITS,
  tutorEventSchema,
  type TutorMessage,
  type TutorRequest,
} from "@/tutor/protocol";
import { useWorkspaceStore } from "@/store/workspace-store";
import { cx } from "@/utils/format";

const CODE_KEY = "algoscope-tutor-code";

/** Only what is on the stage: the algorithm, its input and the current step. */
function currentQuestion(messages: readonly TutorMessage[], code: string): TutorRequest | null {
  const { algorithmId, step, history, values } = useWorkspaceStore.getState();
  if (!algorithmId || !step) return null;
  return {
    algorithm: algorithmId,
    input: JSON.stringify(values, (key, value: unknown) =>
      // Positions only matter for the drawing.
      key === "x" || key === "y" ? undefined : value,
    ).slice(0, TUTOR_LIMITS.input),
    step: {
      number: step.index + 1,
      total: history.length,
      op: step.op.slice(0, 200),
      text: step.text.slice(0, 2000),
      variables: Object.entries(step.vars ?? {})
        .map(([k, v]) => `${k} = ${v}`)
        .join(", ")
        .slice(0, 1000),
    },
    messages: [...messages],
    ...(code && { accessCode: code }),
  };
}

/** Questions to a language model. Only part of the page where the site owner has set it up. */
export function Tutor() {
  const [messages, setMessages] = useState<readonly TutorMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const [code, setCode] = useState("");
  const request = useRef<AbortController | null>(null);
  const isBusy = answer !== null;
  useEffect(() => () => request.current?.abort(), []);

  const ask = async () => {
    const question = draft.trim();
    if (!question || isBusy) return;
    const turns = [...messages, { role: "user", text: question } as const].slice(
      -(TUTOR_LIMITS.turns - 1),
    );
    const saved = code || (sessionStorage.getItem(CODE_KEY) ?? "");
    const body = currentQuestion(turns, saved);
    if (!body) return;
    const abort = new AbortController();
    request.current = abort;
    setProblem(null);
    setAnswer("");
    let text = "";
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: abort.signal,
      });
      if (!response.ok || !response.body) {
        const event = tutorEventSchema.safeParse(await response.json().catch(() => null));
        setNeedsCode(response.status === 401);
        throw new Error(
          event.data?.type === "problem" ? event.data.message : "The tutor cannot be reached.",
        );
      }
      if (saved) sessionStorage.setItem(CODE_KEY, saved);
      setNeedsCode(false);
      for await (const event of readEvents(response.body)) {
        if (event.type === "problem") throw new Error(event.message);
        if (event.type === "text") setAnswer((text += event.text));
        else if (event.isCut) setAnswer((text += " …"));
      }
      if (!text) throw new Error("The tutor did not answer. Try again.");
      setMessages([...turns, { role: "tutor", text: text.slice(0, TUTOR_LIMITS.answer) }]);
      setDraft("");
    } catch (error) {
      if (!abort.signal.aborted)
        setProblem(error instanceof Error ? error.message : "The tutor could not answer.");
    } finally {
      setAnswer(null);
    }
  };
  return (
    <section aria-label="Tutor" className="space-y-3 border-t pt-3">
      <div>
        <h4 className="font-semibold">Ask the tutor</h4>
        <p className="text-xs leading-relaxed text-muted">
          Answers are written by an AI model and can be wrong. Your question, the input and the
          current step are sent to Anthropic. Everything above is computed and not written by AI.
        </p>
      </div>
      <ol aria-live="polite" className="space-y-2">
        {messages.map((m, i) => (
          <Turn key={i} {...m} />
        ))}
        {isBusy && <Turn role="tutor" text={answer || "Thinking…"} />}
      </ol>
      {problem && (
        <p role="alert" className="font-medium text-(--bad-stroke)">
          {problem}
        </p>
      )}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          void ask();
        }}
      >
        {needsCode && (
          <input
            type="password"
            autoComplete="off"
            aria-label="Access code"
            placeholder="Access code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={cx(INPUT_CLASS, "h-9 w-full font-sans")}
          />
        )}
        <textarea
          rows={2}
          aria-label="Your question"
          placeholder="Why does this step come next?"
          maxLength={TUTOR_LIMITS.question}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={cx(INPUT_CLASS, "h-auto w-full py-1.5 font-sans")}
        />
        {isBusy ? (
          <Button icon={Square} onClick={() => request.current?.abort()}>
            Stop
          </Button>
        ) : (
          <Button type="submit" icon={Send} disabled={draft.trim() === ""}>
            Ask
          </Button>
        )}
      </form>
    </section>
  );
}

/** Plain text on purpose: nothing in an answer is interpreted as markup or as a link. */
const Turn = ({ role, text }: TutorMessage) => (
  <li
    className={cx(
      "rounded-lg px-3 py-2 whitespace-pre-wrap",
      role === "user" ? "bg-raised" : "border",
    )}
  >
    <span className="sr-only">{role === "user" ? "You: " : "Tutor: "}</span>
    {text}
  </li>
);
