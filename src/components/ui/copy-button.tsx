"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { IconButton } from "./icon-button";

/** `label` names what is copied, e.g. "pseudocode". */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setStatus("copied"),
      () => setStatus("failed"),
    );
  return (
    <IconButton
      icon={status === "copied" ? Check : Copy}
      label={{ idle: `Copy ${label}`, copied: "Copied", failed: "Could not copy" }[status]}
      onClick={copy}
      tooltip={{ side: "bottom", align: "end" }}
      className="size-8"
    />
  );
}
