import { showToast } from "@/components/ui/toast";

/** Makes opened pages available offline. A new version waits until the user agrees. */
export async function registerServiceWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  let hasAgreed = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hasAgreed) window.location.reload();
  });
  const offer = (worker: ServiceWorker) =>
    showToast(
      "A new version of AlgoScope is ready.",
      {
        label: "Reload",
        run: () => {
          hasAgreed = true;
          worker.postMessage("activate");
        },
      },
      true,
    );
  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      worker?.addEventListener("statechange", () => {
        // The very first installation has no older version to replace.
        if (worker.state === "installed" && navigator.serviceWorker.controller) offer(worker);
      });
    });
  } catch {
    // The site works the same, only not offline.
  }
}
