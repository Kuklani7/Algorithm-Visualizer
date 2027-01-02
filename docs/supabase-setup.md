# Accounts and synchronization with Supabase

Optional. Without it there is no account page, and a classroom connects tabs of one browser only.

**What has been tested:** the decisions about changes, deletions and conflicts, with a store in memory
(`tests/sync.test.ts`), and the rules of a room (`tests/classroom.test.ts`). **What has not:** signing in,
the SQL file and live rooms against a real Supabase project, because none was available. Go through the
checklist below before you rely on it.

## Setup

1. Create a project at <https://supabase.com>.
2. Open the SQL editor and run `supabase/migrations/0001_records.sql`. It creates the table `records` with
   row level security, a limit per account, and the function that deletes an account.
3. Under **Authentication**, set the site URL to your address and add `<your address>/account` to the
   redirect URLs. Email confirmation should stay on.
4. Copy the project URL and the **public** key (anon or publishable) into
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and build again.

Never use the service role key here. Everything with the prefix `NEXT_PUBLIC_` is sent to every visitor.

## How it works

`src/sync/plan.ts` compares three states: this browser, the account, and what both had last time. So a
change on one side is copied, and a deletion is not mistaken for a new record on the other side. If both
sides have changed, nothing is overwritten: the account page lists the conflict, and you choose one version
or keep both.

Workspaces, notes, exercises, benchmark results and progress are synchronized. Settings and favorites stay
in the browser. Data from before the first sign-in is uploaded by the first synchronization.

The account page can export everything and delete the account. Deleting it removes all rows on the server.
The data in the browser stays.

## Classroom

Live rooms use Supabase Realtime broadcast on the channel `room:<code>`. Messages are not stored. Channels
are public for holders of the public key, so the code of a room is its only protection; see
[security.md](security.md).

## Checklist

- [ ] Sign up, confirm the email, sign out, sign in, reset the password
- [ ] Save a workspace on one device and see it on another after synchronizing
- [ ] Change the same workspace on both devices, and check that the conflict is shown
- [ ] Delete on one device, synchronize both
- [ ] Sign in as a second user and check that nothing of the first one is visible
- [ ] Delete the account and check that its rows are gone
- [ ] Join a classroom from a second device
