import type { TextView as TextViewData } from "@/types/view";

export function TextView({ view }: { view: TextViewData }) {
  return (
    <p className="font-mono text-sm leading-7 break-all whitespace-pre-wrap">
      {view.segments.map((segment, i) => (
        <span key={i} className={segment.tone && `cell tone-${segment.tone} rounded px-0.5`}>
          {segment.text}
        </span>
      ))}
    </p>
  );
}
