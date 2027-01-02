import { createWorkerLoop } from "./worker-loop";

const channel = new MessageChannel();
const handle = createWorkerLoop({
  post: (message) => postMessage(message),
  now: () => performance.now(),
  // A message to itself lets a waiting CANCEL through, without the delay of a timer.
  pause: () =>
    new Promise((resolve) => {
      channel.port1.onmessage = () => resolve();
      channel.port2.postMessage(null);
    }),
});
addEventListener("message", (event: MessageEvent<unknown>) => void handle(event.data));
