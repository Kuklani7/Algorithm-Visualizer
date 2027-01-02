"use client";

import { useState } from "react";
import { createCode, readCode, ROOM } from "@/classroom/protocol";
import { openLocal, openRemote } from "@/classroom/transport";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FEATURE_FLAGS } from "@/data/feature-flags";
import { cx } from "@/utils/format";
import { Host } from "./host";
import { Student } from "./student";

const open = FEATURE_FLAGS.cloud ? openRemote : openLocal;

type Role =
  | { readonly kind: "host"; readonly code: string }
  | { readonly kind: "student"; readonly code: string; readonly name: string };

export function ClassroomPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const leave = () => setRole(null);
  if (role?.kind === "host") return <Host code={role.code} open={open} onLeave={leave} />;
  if (role) return <Student code={role.code} name={role.name} open={open} onLeave={leave} />;
  return (
    <>
      <PageHeader title="Classroom">
        <p>
          One person leads an execution, and everyone else sees the same step. Ask what happens next
          and show how the class has answered.
        </p>
        {!FEATURE_FLAGS.cloud && (
          <p className="mt-3 rounded-lg border bg-raised px-4 py-3 text-sm text-fg">
            This site is not connected to a server for live rooms. A room therefore reaches other
            tabs and windows of this browser only. Open this page in a second window to try it.
          </p>
        )}
      </PageHeader>
      <div className="grid gap-10 pb-16 md:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold tracking-tight">Lead a room</h2>
          <p className="mt-1.5 mb-4 leading-relaxed text-muted">
            You get a code to pass on. The room ends when you close it, and after{" "}
            {ROOM.lifetimeMs / 3_600_000} hours at the latest.
          </p>
          <Button
            variant="primary"
            className="h-10 px-4"
            onClick={() =>
              setRole({
                kind: "host",
                code: createCode((n) => crypto.getRandomValues(new Uint8Array(n))),
              })
            }
          >
            Open a room
          </Button>
        </section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const code = readCode(String(form.get("code") ?? ""));
            const name = String(form.get("name") ?? "")
              .trim()
              .slice(0, ROOM.name);
            if (!code) setProblem(`A code has ${ROOM.codeLength} letters and digits.`);
            else if (!name) setProblem("Enter a name.");
            else {
              setProblem(null);
              setRole({ kind: "student", code, name });
            }
          }}
        >
          <h2 className="text-xl font-semibold tracking-tight">Join a room</h2>
          <p className="mt-1.5 mb-4 leading-relaxed text-muted">
            The name is shown to the person who leads. It does not have to be your real one.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1.5 text-sm font-medium">
              <span className="block">Code</span>
              <input
                name="code"
                autoComplete="off"
                spellCheck={false}
                maxLength={9}
                className={cx(INPUT_CLASS, "h-10 w-32 text-lg tracking-widest uppercase")}
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              <span className="block">Name</span>
              <input
                name="name"
                autoComplete="off"
                maxLength={ROOM.name}
                className={cx(INPUT_CLASS, "h-10 w-44 font-sans")}
              />
            </label>
            <Button type="submit" variant="primary" className="h-10 px-4">
              Join
            </Button>
          </div>
          {problem && (
            <p role="alert" className="mt-3 text-sm font-medium text-(--bad-stroke)">
              {problem}
            </p>
          )}
        </form>
      </div>
    </>
  );
}
