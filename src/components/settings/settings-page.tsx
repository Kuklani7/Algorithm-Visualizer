"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StorageNote } from "@/components/ui/storage-note";
import { showToast } from "@/components/ui/toast";
import { PLAYBACK_SPEEDS } from "@/engine/playback";
import { clearLocalData, readStorageUse, type StorageUse } from "@/storage/local-data";
import { LANGUAGES, useSettingsStore, type Language, type Settings } from "@/store/settings-store";

const SHORTCUTS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Left and right arrow", "One step back or forward"],
  ["Home and End", "First or last step"],
  ["R", "Restart"],
  ["Escape", "Cancel an edit, or leave a dialog"],
  ["Ctrl+Z and Ctrl+Y", "Undo or redo a change of the input"],
  ["Ctrl+K", "Search and commands, on every page"],
];

const SWITCHES = [
  ["pseudocode", "Show pseudocode", "The panel with pseudocode is open when an algorithm starts."],
  ["variables", "Show the execution state", "Variables and data structures below the controls."],
  ["graphNotes", "Show values next to vertices", "Distances, discovery times and similar labels."],
  [
    "autosave",
    "Save automatically",
    "Changes to a saved workspace are kept without asking. Your last session can be recovered.",
  ],
  ["shortcuts", "Keyboard shortcuts", "Turn them off if they get in the way of other software."],
] as const satisfies readonly (readonly [keyof Settings, string, string])[];

export function SettingsPage() {
  const { settings, change, reset } = useSettingsStore();
  return (
    <>
      <PageHeader title="Settings">
        <p>They apply at once, everywhere, and are remembered in this browser.</p>
      </PageHeader>
      <div className="max-w-3xl space-y-10 pb-16">
        <Group title="Appearance">
          <Row label="Theme">
            <SegmentedControl
              label="Theme"
              value={settings.theme}
              onChange={(theme) => change({ theme })}
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
                { value: "system", label: "Like the system" },
              ]}
            />
          </Row>
          <Row
            label="Colors in visualizations"
            help="The second palette keeps its colors apart with the common forms of color blindness."
          >
            <SegmentedControl
              label="Colors in visualizations"
              value={settings.palette}
              onChange={(palette) => change({ palette })}
              options={[
                { value: "standard", label: "Standard" },
                { value: "distinct", label: "Color vision friendly" },
              ]}
            />
          </Row>
          <Row label="Text size">
            <SegmentedControl
              label="Text size"
              value={settings.textSize}
              onChange={(textSize) => change({ textSize })}
              options={[
                { value: "normal", label: "Normal" },
                { value: "large", label: "Large" },
                { value: "larger", label: "Larger" },
              ]}
            />
          </Row>
          <Row label="Movement" help="Without movement, steps change at once.">
            <SegmentedControl
              label="Movement"
              value={settings.motion}
              onChange={(motion) => change({ motion })}
              options={[
                { value: "system", label: "Like the system" },
                { value: "reduced", label: "Reduced" },
              ]}
            />
          </Row>
        </Group>
        <Group title="Visualizations">
          <Row label="Speed" help="Used when you open AlgoScope.">
            <SegmentedControl
              label="Speed"
              value={String(settings.speed)}
              onChange={(value) =>
                change({ speed: PLAYBACK_SPEEDS.find((s) => String(s) === value) ?? 1 })
              }
              options={PLAYBACK_SPEEDS.map((s) => ({ value: String(s), label: `${s}×` }))}
            />
          </Row>
          <Row label="Layout" help="Panels can always be opened and closed below the stage.">
            <SegmentedControl
              label="Layout"
              value={settings.layout}
              onChange={(layout) => change({ layout })}
              options={[
                { value: "full", label: "All panels" },
                { value: "focused", label: "Only the stage" },
              ]}
            />
          </Row>
          <Row label="Programming language" help="Shown first in the reference code.">
            <SegmentedControl
              label="Programming language"
              value={settings.language}
              onChange={(language) => change({ language })}
              options={(Object.keys(LANGUAGES) as Language[]).map((l) => ({
                value: l,
                label: LANGUAGES[l].name,
              }))}
            />
          </Row>
          {SWITCHES.map(([key, label, help]) => (
            <label key={key} className="flex items-start justify-between gap-6 py-3.5">
              <span>
                <span className="font-medium">{label}</span>
                <span className="block text-sm leading-relaxed text-muted">{help}</span>
              </span>
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) => change({ [key]: e.target.checked })}
                className="mt-1 size-5 shrink-0 accent-primary"
              />
            </label>
          ))}
        </Group>
        <Group title="Keyboard">
          <dl className="grid gap-x-8 gap-y-2.5 py-3.5 sm:grid-cols-[14rem_1fr]">
            {SHORTCUTS.map(([keys, action]) => (
              <div key={keys} className="contents">
                <dt className="font-mono text-sm font-medium">{keys}</dt>
                <dd className="text-muted max-sm:-mt-2">{action}</dd>
              </div>
            ))}
          </dl>
        </Group>
        <LocalData />
        <div className="flex flex-wrap gap-2 border-t pt-6">
          <Button
            icon={RotateCcw}
            onClick={() => {
              reset();
              showToast("The defaults are back.");
            }}
          >
            Restore the default settings
          </Button>
          <Link
            href="/playground?tour=start"
            className="inline-flex min-h-8 items-center rounded-md border bg-surface px-2.5 py-1 text-sm font-medium hover:bg-raised"
          >
            Take the tour again
          </Link>
        </div>
      </div>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-2 divide-y border-t">{children}</div>
    </section>
  );
}
function Row({ label, help, children }: { label: string; help?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3.5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-medium">{label}</p>
        {help && <p className="text-sm leading-relaxed text-muted">{help}</p>}
      </div>
      <div className="max-w-full overflow-x-auto">{children}</div>
    </div>
  );
}

const megabytes = (bytes: number) =>
  bytes < 100_000 ? "less than 0.1 MB" : `${(bytes / 1_000_000).toFixed(1)} MB`;

function LocalData() {
  const [use, setUse] = useState<StorageUse | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    readStorageUse().then(setUse, (e: unknown) =>
      setProblem(e instanceof Error ? e.message : "The storage could not be read."),
    );
  }, []);
  const counts = use && [
    [use.counts.workspaces, "saved workspaces", "/workspaces"],
    [use.counts.notes, "notes", "/notes"],
    [use.counts.exercises, "exercises", "/instructor"],
    [use.counts.experiments, "benchmarks", "/benchmark#history"],
    [use.counts.progress, "learning results", "/dashboard"],
  ];
  return (
    <section aria-label="Data in this browser">
      <h2 className="text-xl font-semibold tracking-tight">Data in this browser</h2>
      <div className="mt-2 space-y-3 border-t pt-3.5 leading-relaxed">
        <StorageNote isPersistent={use?.isPersistent ?? true} problem={problem} />
        {counts && (
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {counts.map(([count, label, href]) => (
              <li key={label}>
                <Link href={String(href)} className="text-secondary hover:underline">
                  {count} {label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {use?.used != null && (
          <p className="text-sm text-muted">
            This site uses {megabytes(use.used)}
            {use.quota ? ` of about ${Math.round(use.quota / 1_000_000_000)} GB available` : ""}.
          </p>
        )}
        <p className="text-sm text-muted">
          Each of these pages can export its data. What you delete here cannot be brought back.
        </p>
        <ConfirmButton
          icon={Trash2}
          label="Delete all local data"
          question="This deletes saved workspaces, notes, exercises, benchmarks, progress, favorites and settings from this browser. Files you have exported are not affected."
          confirmLabel="Delete everything"
          onConfirm={() =>
            clearLocalData().then(
              // A fresh start, because pages keep what they have read.
              () => window.location.reload(),
              (e: unknown) => setProblem(e instanceof Error ? e.message : "Nothing was deleted."),
            )
          }
        />
      </div>
    </section>
  );
}
