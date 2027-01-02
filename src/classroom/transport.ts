/** How messages travel. The room does not know which transport it uses. */
import { messageSchema, type RoomMessage } from "./protocol";

export interface Transport {
  readonly send: (message: RoomMessage) => void;
  readonly close: () => void;
}
export type OpenTransport = (
  code: string,
  onMessage: (message: RoomMessage) => void,
  onProblem: (message: string) => void,
) => Transport;

const deliver = (data: unknown, onMessage: (message: RoomMessage) => void) => {
  const parsed = messageSchema.safeParse(data);
  if (parsed.success) onMessage(parsed.data);
};

/** Connects tabs of one browser. Good for trying things out, and on a shared computer. */
export const openLocal: OpenTransport = (code, onMessage, onProblem) => {
  if (typeof BroadcastChannel === "undefined") {
    onProblem("This browser cannot connect its tabs.");
    return { send: () => undefined, close: () => undefined };
  }
  const channel = new BroadcastChannel(`algoscope-room-${code}`);
  channel.onmessage = (event: MessageEvent<unknown>) => deliver(event.data, onMessage);
  return { send: (message) => channel.postMessage(message), close: () => channel.close() };
};

/** Connects devices through Supabase Realtime. Messages are passed on and not stored. */
export const openRemote: OpenTransport = (code, onMessage, onProblem) => {
  let isClosed = false;
  let isReady = false;
  const waiting: RoomMessage[] = [];
  let push = (message: RoomMessage) => void waiting.push(message);
  let close = () => undefined as void;
  void import("@/sync/supabase").then(
    ({ getSupabase }) => {
      if (isClosed) return;
      const db = getSupabase();
      const channel = db.channel(`room:${code}`, { config: { broadcast: { self: false } } });
      close = () => void db.removeChannel(channel);
      push = (message) => {
        if (isReady) void channel.send({ type: "broadcast", event: "message", payload: message });
        else waiting.push(message);
      };
      channel
        .on("broadcast", { event: "message" }, ({ payload }: { payload: unknown }) =>
          deliver(payload, onMessage),
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            isReady = true;
            waiting.splice(0).forEach(push);
          } else if (!isClosed && (status === "CHANNEL_ERROR" || status === "TIMED_OUT"))
            onProblem("The connection was lost. It is tried again automatically.");
        });
    },
    () => onProblem("The connection could not be loaded."),
  );
  return {
    send: (message) => push(message),
    close: () => {
      isClosed = true;
      close();
    },
  };
};
