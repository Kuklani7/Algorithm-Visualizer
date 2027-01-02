"use client";

import { useId, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { renderReport, stepsToCsv } from "@/export/documents";
import { renderPicture, type GraphContext, type Picture } from "@/export/svg";
import type { Theme } from "@/export/palette";
import { sessionToFile } from "@/session/codec";
import { download, fileName } from "@/storage/files";
import type { Note } from "@/storage/notes";
import { currentSession } from "@/store/playground-session";
import { graphEntry, selectGraph, useWorkspaceStore } from "@/store/workspace-store";
import type { GraphInput } from "@/types/graph";
import type { Field, FieldValue, GridInput, Operation, Row } from "@/types/input";
import { cx } from "@/utils/format";
import { graphToText, operationsToText } from "@/utils/input-text";

/** Browsers refuse larger canvases, some of them without an error. */
const MAX_PIXELS = 24_000_000;

const FORMATS = [
  { value: "png", label: "PNG", help: "A picture of the current step." },
  { value: "svg", label: "SVG", help: "The same picture, sharp at every size." },
  { value: "json", label: "JSON", help: "The input and the step. Can be opened in AlgoScope." },
  { value: "csv", label: "CSV", help: "Every step with its variables, for a spreadsheet." },
  { value: "html", label: "Report", help: "A page to print or to save as a PDF." },
] as const;
type Format = (typeof FORMATS)[number]["value"];
const EXTENSIONS: Record<Format, string> = {
  png: "png",
  svg: "svg",
  json: "algoscope.json",
  csv: "csv",
  html: "html",
};

/** Input values as people would write them. */
function describeValue(field: Field, value: FieldValue): string {
  switch (field.type) {
    case "graph": {
      const { graph } = value as GraphInput;
      return `${graph.directed ? "Directed" : "Undirected"}. ${graphToText(graph, field.weighted).replaceAll("\n", ", ")}`;
    }
    case "operations":
      return operationsToText(value as readonly Operation[]).replaceAll("\n", ", ");
    case "grid": {
      const { walls, start, goal } = value as GridInput;
      return `${walls.length} rows, ${walls[0]?.length ?? 0} columns, ${walls.flat().filter(Boolean).length} walls, start ${start.join(", ")}, target ${goal.join(", ")}`;
    }
    case "rows":
      return (value as readonly Row[])
        .map((row) => field.columns.map((c) => `${c.label} ${row[c.key]}`).join(", "))
        .join("; ");
    case "matrix":
      return (value as readonly (readonly number[])[]).map((r) => r.join(" ")).join("; ");
    case "ints":
      return (value as readonly number[]).join(", ");
    case "select":
      return field.options.find((o) => o.value === value)?.label ?? String(value);
    default:
      return String(value);
  }
}

async function toPng({ svg, width, height }: Picture, scale: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("The picture could not be drawn."));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot draw pictures.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The picture is too large. Choose a smaller scale.");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ExportDialog({ notes, onClose }: { notes: readonly Note[]; onClose: () => void }) {
  const { module, step, values, history, playback, algorithmId } = useWorkspaceStore.getState();
  const entry = algorithmId ? getEntry(algorithmId) : null;
  const [format, setFormat] = useState<Format>("png");
  const [name, setName] = useState(() =>
    entry ? `${entry.name} step ${playback.index + 1}` : "AlgoScope",
  );
  const [theme, setTheme] = useState<Theme | "transparent">(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light",
  );
  const [scale, setScale] = useState("2");
  const [parts, setParts] = useState({ title: true, step: true, result: true, legend: true });
  const [withNotes, setWithNotes] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isBusy, setBusy] = useState(false);
  const id = useId();

  const context = useMemo((): GraphContext | null => {
    const input = selectGraph({ module, values });
    const field = graphEntry(module)?.[1];
    return input && field
      ? {
          input,
          showWeights: field.weighted,
          showSource: field.needsSource,
          showTarget: field.needsTarget,
        }
      : null;
  }, [module, values]);
  const isPicture = format === "png" || format === "svg";
  const picture = useMemo(() => {
    if (!step) return null;
    return renderPicture(step.views, context, {
      theme: theme === "dark" ? "dark" : "light",
      isTransparent: theme === "transparent",
      title: parts.title ? entry?.name : undefined,
      caption: parts.step ? `Step ${playback.index + 1}. ${step.op}: ${step.text}` : undefined,
      result: parts.result ? step.result : undefined,
      legend: parts.legend ? module?.legend : undefined,
    });
  }, [step, context, theme, parts, entry, module, playback.index]);

  if (!entry || !module) return null;
  const pixels = picture ? picture.width * picture.height * Number(scale) ** 2 : 0;
  const isTooLarge = format === "png" && pixels > MAX_PIXELS;
  const needsSteps = format !== "json";

  const save = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const file = fileName(name, EXTENSIONS[format]);
      if (format === "json") {
        const session = currentSession();
        if (session)
          download(
            file,
            sessionToFile({ ...session, title: name.slice(0, 80) }),
            "application/json",
          );
      } else if (format === "csv") download(file, stepsToCsv(history), "text/csv");
      else if (format === "html") {
        const report = renderReport({
          title: entry.name,
          date: new Date().toLocaleDateString("en-US", { dateStyle: "long" }),
          input: Object.entries(module.fields).map(([key, field]) => [
            field.label,
            describeValue(field, values[key] ?? field.default),
          ]),
          complexity: entry,
          pseudocode: module.pseudocode,
          picture: step
            ? renderPicture(step.views, context, { theme: "light", isTransparent: true }).svg
            : null,
          pictureCaption: `Step ${playback.index + 1} of ${history.length}. ${step?.text ?? ""}`,
          history,
          notes: withNotes ? notes : [],
        });
        download(file, report, "text/html");
      } else if (picture)
        download(
          file,
          format === "svg" ? picture.svg : await toPng(picture, Number(scale)),
          "image/svg+xml",
        );
      onClose();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "The file could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const option = (key: keyof typeof parts, label: string) => (
    <Checkbox checked={parts[key]} onChange={(value) => setParts({ ...parts, [key]: value })}>
      {label}
    </Checkbox>
  );
  return (
    <Dialog title="Export" onClose={onClose} size="wide">
      <div className="grid gap-6 text-sm md:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="font-semibold">Format</p>
            <SegmentedControl
              label="Format"
              value={format}
              options={FORMATS}
              onChange={(next) => setFormat(next)}
            />
            <p className="text-muted">{FORMATS.find((f) => f.value === format)?.help}</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={id} className="font-semibold">
              File name
            </label>
            <div className="flex items-center gap-2">
              <input
                id={id}
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                className={cx(INPUT_CLASS, "h-9 min-w-0 flex-1 font-sans")}
              />
              <span className="text-muted">.{EXTENSIONS[format]}</span>
            </div>
          </div>
          {isPicture && (
            <>
              <div className="space-y-2">
                <p className="font-semibold">Background</p>
                <SegmentedControl
                  label="Background"
                  value={theme}
                  options={[
                    { value: "light", label: "Light" },
                    { value: "dark", label: "Dark" },
                    { value: "transparent", label: "Transparent" },
                  ]}
                  onChange={setTheme}
                />
              </div>
              {format === "png" && (
                <div className="space-y-2">
                  <p className="font-semibold">Scale</p>
                  <SegmentedControl
                    label="Scale"
                    value={scale}
                    options={["1", "2", "3", "4"].map((v) => ({ value: v, label: `${v}x` }))}
                    onChange={setScale}
                  />
                </div>
              )}
              <fieldset className="space-y-1.5">
                <legend className="mb-1.5 font-semibold">Include</legend>
                {option("title", "Name of the algorithm")}
                {option("step", "Explanation of the step")}
                {option("result", "Result, if this step has one")}
                {option("legend", "Legend")}
              </fieldset>
            </>
          )}
          {format === "html" && notes.length > 0 && (
            <Checkbox checked={withNotes} onChange={setWithNotes}>
              Include my notes on this algorithm
            </Checkbox>
          )}
          {(problem ?? isTooLarge) && (
            <p role="alert" className="font-medium text-(--bad-stroke)">
              {problem ?? "This picture is too large. Choose a smaller scale or SVG."}
            </p>
          )}
          <Button
            icon={Download}
            variant="primary"
            disabled={isBusy || isTooLarge || name.trim() === "" || (needsSteps && !step)}
            onClick={() => void save()}
            className="h-10 w-full"
          >
            Download {FORMATS.find((f) => f.value === format)?.label}
          </Button>
          {needsSteps && !step && (
            <p className="text-muted">The current input cannot be run, so there are no steps.</p>
          )}
        </div>
        {isPicture && picture && (
          <figure className="min-w-0 space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture made in the browser */}
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(picture.svg)}`}
              alt={`Preview of ${entry.name}, step ${playback.index + 1}`}
              className="max-h-96 w-full rounded-lg border object-contain"
            />
            {format === "png" && (
              <figcaption className="text-muted">
                {Math.round(picture.width * Number(scale))} ×{" "}
                {Math.round(picture.height * Number(scale))} pixels
              </figcaption>
            )}
          </figure>
        )}
      </div>
    </Dialog>
  );
}
