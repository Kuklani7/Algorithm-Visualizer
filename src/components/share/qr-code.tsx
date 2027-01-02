"use client";

import { useEffect, useState } from "react";

/** The most that the largest code can hold with low error correction. */
const MAX_BYTES = 2900;
/** Denser codes are hard to read from a projector. */
const COMFORTABLE_MODULES = 97;
const QUIET = 4;

/** A QR code that is made in the browser. Nothing is sent to a service. */
export function QrCode({ text, size = 240 }: { text: string; size?: number }) {
  const [modules, setModules] = useState<boolean[][] | "too large" | null>(null);
  useEffect(() => {
    let isCurrent = true;
    void import("qrcode-generator").then(({ default: qrcode }) => {
      if (!isCurrent) return;
      if (text.length > MAX_BYTES) {
        setModules("too large");
        return;
      }
      const code = qrcode(0, "L");
      code.addData(text, "Byte");
      code.make();
      const n = code.getModuleCount();
      setModules(
        Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => code.isDark(r, c))),
      );
    });
    return () => {
      isCurrent = false;
    };
  }, [text]);

  if (modules === null) return <p role="status">Creating the QR code</p>;
  if (modules === "too large")
    return (
      <p role="status" className="leading-relaxed">
        This link is too long for a QR code. Use a smaller input, or copy the link instead.
      </p>
    );
  const n = modules.length;
  const path = modules
    .flatMap((row, r) => row.map((dark, c) => (dark ? `M${c + QUIET} ${r + QUIET}h1v1h-1z` : "")))
    .join("");
  return (
    <figure className="space-y-2">
      <svg
        viewBox={`0 0 ${n + 2 * QUIET} ${n + 2 * QUIET}`}
        role="img"
        aria-label="QR code with the link"
        style={{ width: size }}
        className="max-w-full rounded-md"
        shapeRendering="crispEdges"
      >
        {/* Cameras need dark on light in both themes. */}
        <rect width="100%" height="100%" fill="#fff" />
        <path d={path} fill="#000" />
      </svg>
      {n > COMFORTABLE_MODULES && (
        <figcaption className="leading-relaxed text-muted">
          This code is very detailed because the link is long. It may only work when it is shown
          large. Smaller inputs give a simpler code.
        </figcaption>
      )}
    </figure>
  );
}
