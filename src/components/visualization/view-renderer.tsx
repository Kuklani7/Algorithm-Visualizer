"use client";

import dynamic from "next/dynamic";
import type { View } from "@/types/view";

// Takes about the height of a view, so that the panels around it do not jump when it arrives.
const loading = () => <p className="min-h-40 text-sm text-muted">Loading…</p>;

// One chunk per renderer: an array page never downloads the timeline.
const ArrayView = dynamic(() => import("./array-view").then((m) => m.ArrayView), { loading });
const TableView = dynamic(() => import("./table-view").then((m) => m.TableView), { loading });
const SequenceView = dynamic(() => import("./sequence-view").then((m) => m.SequenceView), {
  loading,
});
const TreeView = dynamic(() => import("./tree-view").then((m) => m.TreeView), { loading });
const TimelineView = dynamic(() => import("./timeline-view").then((m) => m.TimelineView), {
  loading,
});
const BucketsView = dynamic(() => import("./buckets-view").then((m) => m.BucketsView), { loading });
const LinkedView = dynamic(() => import("./linked-view").then((m) => m.LinkedView), { loading });
const TextView = dynamic(() => import("./text-view").then((m) => m.TextView), { loading });

/** Draws every view that is not edited on the stage. Graphs and grids have editors instead. */
export function ViewRenderer({ view }: { view: View }) {
  switch (view.kind) {
    case "array":
      return <ArrayView view={view} />;
    case "table":
      return <TableView view={view} />;
    case "sequence":
      return <SequenceView view={view} />;
    case "tree":
      return <TreeView view={view} />;
    case "timeline":
      return <TimelineView view={view} />;
    case "buckets":
      return <BucketsView view={view} />;
    case "linked":
      return <LinkedView view={view} />;
    case "text":
      return <TextView view={view} />;
    case "graph":
    case "grid":
      return null;
  }
}
