import { cx } from "@/utils/format";

interface PseudocodeProps {
  code: readonly string[];
  activeLines?: readonly number[];
}

export function Pseudocode({ code, activeLines = [] }: PseudocodeProps) {
  return (
    <ol aria-label="Pseudocode" className="py-1 font-mono text-[0.76rem] leading-[1.4rem]">
      {code.map((line, i) => {
        const isActive = activeLines.includes(i + 1);
        const indent = line.length - line.trimStart().length;
        return (
          <li
            key={i}
            aria-current={isActive ? "step" : undefined}
            className={cx(
              // The copy button sits over the end of the first line.
              i === 0 ? "pr-11" : "pr-3",
              "flex border-l-[3px] transition-colors",
              isActive
                ? "border-highlight bg-highlight/15 text-fg"
                : "border-transparent text-muted",
            )}
          >
            <span
              aria-hidden="true"
              className="w-8 shrink-0 pr-2.5 text-right opacity-70 select-none"
            >
              {i + 1}
            </span>
            {/* Long lines wrap with a hanging indent. */}
            <span style={{ paddingLeft: `${indent + 2}ch`, textIndent: "-2ch" }}>
              {line.trim()}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
