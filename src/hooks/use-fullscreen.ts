import { useEffect, useState, type RefObject } from "react";

/** Fills the window with an element, and the screen where the browser allows it. */
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [isFullscreen, setFullscreen] = useState(false);

  // The browser can leave fullscreen on its own, for example with Escape.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFullscreen(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    if (isFullscreen) {
      setFullscreen(false);
      if (document.fullscreenElement) void document.exitFullscreen();
      return;
    }
    setFullscreen(true);
    // Where the Fullscreen API is missing or refused, filling the window still works.
    ref.current?.requestFullscreen?.().catch(() => undefined);
  };
  return { isFullscreen, toggleFullscreen };
}
