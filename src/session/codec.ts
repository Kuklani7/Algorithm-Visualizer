/** Sessions as links: JSON, compressed, in characters that are safe in a URL. */
import { SESSION_PATHS } from "./paths";
import { parseSession, type Session } from "./schema";
import { SessionError } from "./values";

export const SESSION_KEY = "session";
/** Longer links are cut off by some messengers and mail programs. */
export const MAX_LINK_LENGTH = 8000;
/** Protects against small links that unpack to huge data. */
export const MAX_SESSION_BYTES = 200_000;
const MAX_ENCODED = 300_000;

async function collect(stream: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new SessionError("This session is too large to open.");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.length;
  }
  return all;
}
const pipe = (bytes: Uint8Array, transform: CompressionStream | DecompressionStream) =>
  new Blob([bytes as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(transform as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>);

function toBase64Url(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 4096)
    text += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function fromBase64Url(text: string): Uint8Array {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

export async function encodeSession(session: Session): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(session));
  return toBase64Url(
    await collect(pipe(bytes, new CompressionStream("deflate-raw")), MAX_SESSION_BYTES),
  );
}

export async function decodeSession(text: string): Promise<Session> {
  if (text.length > MAX_ENCODED) throw new SessionError("This link is too long to be opened.");
  let data: unknown;
  try {
    const bytes = await collect(
      pipe(fromBase64Url(text), new DecompressionStream("deflate-raw")),
      MAX_SESSION_BYTES,
    );
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    if (error instanceof SessionError) throw error;
    throw new SessionError("This link is damaged or incomplete. Ask for it again.");
  }
  return parseSession(data);
}

/** `origin` is where the app is running, so links work on any domain. */
export async function sessionLink(session: Session, origin: string): Promise<string> {
  return `${origin}${SESSION_PATHS[session.kind]}#${SESSION_KEY}=${await encodeSession(session)}`;
}

/** The encoded session in a URL fragment, or null. */
export function sessionInHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, "")).get(SESSION_KEY);
}

export function sessionToFile(session: Session): string {
  return JSON.stringify({ format: "algoscope-session", ...session }, null, 2);
}
export function sessionFromFile(text: string): Session {
  if (text.length > MAX_SESSION_BYTES) throw new SessionError("This file is too large.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new SessionError("This file is not valid JSON.");
  }
  return parseSession(data);
}
