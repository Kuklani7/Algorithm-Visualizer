"use client";

import { useId } from "react";

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string; title?: string }[];
  onChange: (value: T) => void;
}

/** Built on native radio inputs, so arrow-key navigation comes for free. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <fieldset className="inline-flex shrink-0 rounded-lg border border-line bg-bg p-0.5">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          title={option.title}
          className="rounded-md px-2 py-1.5 text-sm font-medium text-muted transition-colors hover:text-fg has-checked:bg-raised has-checked:text-fg has-focus-visible:outline-2 has-focus-visible:outline-secondary sm:px-3"
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
