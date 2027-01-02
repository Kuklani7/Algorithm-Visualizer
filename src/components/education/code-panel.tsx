"use client";

import { useMemo, useRef, useState } from "react";
import { AArrowDown, AArrowUp, Download, Maximize2, Minimize2 } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { IconButton } from "@/components/ui/icon-button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { download } from "@/storage/files";
import { LANGUAGES, useSettings, type Language } from "@/store/settings-store";
import { cx } from "@/utils/format";
import { highlight, type TokenKind } from "@/utils/highlight";

const SIZES = [12, 13, 14, 16, 18, 21, 24];
const COLORS: Readonly<Record<TokenKind, string>> = {
  plain: "",
  keyword: "text-secondary font-medium",
  comment: "text-muted italic",
  string: "text-primary",
  number: "text-highlight",
};

export type ReferenceCode = Readonly<Record<Language, string>>;

/** The same implementation in four languages. It is shown, never run. */
export function CodePanel({ name, code }: { name: string; code: ReferenceCode }) {
  const preferred = useSettings().language;
  const [choice, setChoice] = useState<Language | null>(null);
  const [size, setSize] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(ref);
  const language = choice ?? preferred;
  const text = code[language].trimEnd();
  const lines = useMemo(() => highlight(text, language), [text, language]);
  const at = isFullscreen ? size + 2 : size;
  return (
    <div
      ref={ref}
      data-code={language}
      onKeyDown={(e) => {
        if (e.key === "Escape" && isFullscreen) toggleFullscreen();
      }}
      className={cx(
        "flex min-w-0 flex-col overflow-hidden border bg-surface text-fg",
        isFullscreen ? "fixed inset-0 z-50" : "rounded-xl",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b py-1.5 pr-1 pl-2">
        <SegmentedControl
          label="Language"
          value={language}
          onChange={setChoice}
          options={(Object.keys(LANGUAGES) as Language[]).map((l) => ({
            value: l,
            label: LANGUAGES[l].name,
          }))}
        />
        <div className="flex items-center">
          <IconButton
            icon={AArrowDown}
            label="Smaller text"
            disabled={size === 0}
            onClick={() => setSize(size - 1)}
            tooltip={{ side: "bottom" }}
            className="size-8"
          />
          <IconButton
            icon={AArrowUp}
            label="Larger text"
            disabled={size === SIZES.length - 3}
            onClick={() => setSize(size + 1)}
            tooltip={{ side: "bottom" }}
            className="size-8"
          />
          <IconButton
            icon={Download}
            label={`Download ${LANGUAGES[language].name} file`}
            hint="Download"
            onClick={() => download(`${name}.${LANGUAGES[language].extension}`, code[language])}
            tooltip={{ side: "bottom", align: "end" }}
            className="size-8"
          />
          <IconButton
            icon={isFullscreen ? Minimize2 : Maximize2}
            label={isFullscreen ? "Leave fullscreen" : "Show code in fullscreen"}
            onClick={toggleFullscreen}
            tooltip={{ side: "bottom", align: "end" }}
            className="size-8"
          />
          <CopyButton label={`${LANGUAGES[language].name} code`} text={text} />
        </div>
      </div>
      <pre
        tabIndex={0}
        aria-label={`${LANGUAGES[language].name} code`}
        style={{ fontSize: `${(SIZES[at] ?? 14) / 16}rem` }}
        className={cx(
          "relative overflow-auto py-3 font-mono leading-relaxed",
          !isFullscreen && "max-h-[36rem]",
        )}
      >
        <code className="block min-w-max">
          {lines.map((line, i) => (
            <span key={i} className="block pr-4">
              <span
                aria-hidden="true"
                className="mr-4 inline-block w-10 text-right text-muted select-none"
              >
                {i + 1}
              </span>
              {line.map((token, j) =>
                token.kind === "plain" ? (
                  token.text
                ) : (
                  <span key={j} className={COLORS[token.kind]}>
                    {token.text}
                  </span>
                ),
              )}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
