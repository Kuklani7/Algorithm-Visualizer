"use client";

import { useRef, type ReactNode } from "react";
import { FileUp } from "lucide-react";
import { readTextFile } from "@/storage/files";
import { Button } from "./button";
import { showToast } from "./toast";

/** Lets someone choose a file and hands over its text. Problems are shown as a message. */
export function FileButton({
  label,
  accept = ".json,application/json",
  onText,
  children,
}: {
  /** Name of the file input, for screen readers and tests. */
  label: string;
  accept?: string;
  onText: (text: string, name: string) => void | Promise<void>;
  children: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const read = async (file: File | undefined) => {
    if (!file) return;
    try {
      await onText(await readTextFile(file), file.name);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "The file could not be read.");
    }
  };
  return (
    <>
      <Button icon={FileUp} onClick={() => ref.current?.click()}>
        {children}
      </Button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        aria-label={label}
        tabIndex={-1}
        className="sr-only"
        onChange={(e) => {
          void read(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}
