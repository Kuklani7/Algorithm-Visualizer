"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { Download, LogOut, RefreshCw, Trash2 } from "lucide-react";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { loadActivity } from "@/learning/activity";
import { exercises } from "@/storage/exercises";
import { download } from "@/storage/files";
import { notes } from "@/storage/notes";
import { workspaces } from "@/storage/workspaces";
import { forgetBase, resolveConflict, synchronize, type Resolution } from "@/sync/engine";
import type { Conflict, SyncRecord } from "@/sync/plan";
import { createRemoteStore, getSupabase } from "@/sync/supabase";
import { cx, formatDate } from "@/utils/format";

type Mode = "in" | "up" | "reset";
const FIELD = cx(INPUT_CLASS, "h-10 w-full font-sans font-normal");
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "This did not work. Try again.";

export function AccountPage() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [isRecovering, setRecovering] = useState(false);
  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <>
      <PageHeader title="Account">
        <p>
          An account is optional. It keeps a copy of your workspaces, notes, exercises, benchmarks
          and progress, so that you can use them on another device.
        </p>
      </PageHeader>
      <div className="max-w-2xl pb-16">
        {user === undefined ? (
          <p className="text-muted">Checking whether you are signed in…</p>
        ) : user === null ? (
          <SignIn />
        ) : isRecovering ? (
          <NewPassword onDone={() => setRecovering(false)} />
        ) : (
          <SignedIn user={user} />
        )}
      </div>
    </>
  );
}

function SignIn() {
  const [mode, setMode] = useState<Mode>("in");
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const { auth } = getSupabase();
    const redirect = `${window.location.origin}/account`;
    setBusy(true);
    setMessage(null);
    try {
      const { error } =
        mode === "in"
          ? await auth.signInWithPassword({ email, password })
          : mode === "up"
            ? await auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
            : await auth.resetPasswordForEmail(email, { redirectTo: redirect });
      if (error) throw error;
      if (mode !== "in")
        setMessage(
          mode === "up"
            ? "Open the link in the message we have sent to confirm your address."
            : "If this address has an account, a message with a link is on its way.",
        );
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="max-w-sm space-y-4">
      <SegmentedControl
        label="What to do"
        value={mode}
        onChange={setMode}
        options={[
          { value: "in", label: "Sign in" },
          { value: "up", label: "Create account" },
          { value: "reset", label: "Forgot password" },
        ]}
      />
      <label className="block space-y-1.5 text-sm font-medium">
        <span>Email</span>
        <input name="email" type="email" required autoComplete="email" className={FIELD} />
      </label>
      {mode !== "reset" && (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Password{mode === "up" && ", at least 10 characters"}</span>
          <input
            name="password"
            type="password"
            required
            minLength={mode === "up" ? 10 : 1}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
            className={FIELD}
          />
        </label>
      )}
      <Button type="submit" variant="primary" className="h-10 px-5" disabled={isBusy}>
        {{ in: "Sign in", up: "Create account", reset: "Send the link" }[mode]}
      </Button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      className="max-w-sm space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        void getSupabase()
          .auth.updateUser({ password })
          .then(({ error }) => (error ? setProblem(error.message) : onDone()));
      }}
    >
      <label className="block space-y-1.5 text-sm font-medium">
        <span>New password, at least 10 characters</span>
        <input
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          className={FIELD}
        />
      </label>
      <Button type="submit" variant="primary">
        Save the new password
      </Button>
      {problem && <p role="alert">{problem}</p>}
    </form>
  );
}

const nameOf = (record: SyncRecord | null): string => {
  const d = record?.data as
    { name?: string; label?: string; exercise?: { title?: string } } | undefined;
  return d?.name ?? d?.label ?? d?.exercise?.title ?? record?.collection ?? "Record";
};
const stateOf = (record: SyncRecord | null): string => {
  const at = (record?.data as { updatedAt?: string } | undefined)?.updatedAt;
  return record ? (at ? `changed on ${formatDate(at)}` : "changed") : "deleted";
};

function SignedIn({ user }: { user: User }) {
  const [message, setMessage] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<readonly Conflict[]>([]);
  const [isBusy, setBusy] = useState(false);
  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await action());
    } catch (error) {
      setMessage(messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  const reload = () =>
    Promise.all([workspaces.load(), notes.load(), exercises.load(), loadActivity()]);
  const sync = () =>
    run(async () => {
      const result = await synchronize(createRemoteStore(getSupabase()));
      setConflicts(result.conflicts);
      await reload();
      return `${result.uploaded} uploaded, ${result.downloaded} downloaded, ${result.deleted} deleted.${result.skipped > 0 ? ` ${result.skipped} could not be read by this version.` : ""}`;
    });
  const resolve = (conflict: Conflict, choice: Resolution) =>
    run(async () => {
      await resolveConflict(createRemoteStore(getSupabase()), conflict, choice);
      setConflicts((list) => list.filter((c) => c.key !== conflict.key));
      await reload();
      return null;
    });
  return (
    <div className="space-y-8">
      <p>
        Signed in as <span className="font-medium">{user.email}</span>.
      </p>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Synchronize</h2>
        <p className="leading-relaxed text-muted">
          Compares this browser with your account. The first time, everything in this browser is
          added to the account. Nothing happens in the background.
        </p>
        <Button
          icon={RefreshCw}
          variant="primary"
          className="h-10 px-4"
          disabled={isBusy}
          onClick={() => void sync()}
        >
          {isBusy ? "Working" : "Synchronize now"}
        </Button>
        {message && <p role="status">{message}</p>}
        {conflicts.length > 0 && (
          <ul aria-label="Conflicts" className="divide-y border-y">
            {conflicts.map((c) => (
              <li key={c.key} className="space-y-2 py-3">
                <p>
                  <span className="font-medium">{nameOf(c.local ?? c.remote)}</span> was changed in
                  two places. Here: {stateOf(c.local)}. In the account: {stateOf(c.remote)}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={isBusy} onClick={() => void resolve(c, "local")}>
                    Keep this browser
                  </Button>
                  <Button disabled={isBusy} onClick={() => void resolve(c, "remote")}>
                    Keep the account
                  </Button>
                  {c.local && c.remote && (
                    <Button disabled={isBusy} onClick={() => void resolve(c, "both")}>
                      Keep both
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Your data</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={Download}
            disabled={isBusy}
            onClick={() =>
              void run(async () => {
                const records = await createRemoteStore(getSupabase()).list();
                download(
                  "algoscope-account.json",
                  JSON.stringify({ format: "algoscope-account", version: 1, records }, null, 2),
                  "application/json",
                );
                return null;
              })
            }
          >
            Export the account
          </Button>
          <Button
            icon={LogOut}
            disabled={isBusy}
            onClick={() =>
              void run(async () => {
                await getSupabase().auth.signOut();
                await forgetBase();
                return null;
              })
            }
          >
            Sign out
          </Button>
          <ConfirmButton
            icon={Trash2}
            label="Delete the account"
            question="This deletes the account and every record in it from the server. What is stored in this browser stays."
            confirmLabel="Delete the account"
            disabled={isBusy}
            onConfirm={() =>
              void run(async () => {
                const { error } = await getSupabase().rpc("delete_account");
                if (error) throw error;
                await getSupabase().auth.signOut({ scope: "local" });
                await forgetBase();
                return null;
              })
            }
          />
        </div>
      </section>
    </div>
  );
}
