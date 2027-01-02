"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Copy, Download, ExternalLink, QrCode as QrIcon, Share2 } from "lucide-react";
import { getEntry } from "@/algorithms/catalog";
import { INPUT_CLASS } from "@/components/inputs/draft-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { showToast } from "@/components/ui/toast";
import { MAX_LINK_LENGTH, sessionLink, sessionToFile } from "@/session/codec";
import type { Session, SharedNote } from "@/session/schema";
import type { AlgorithmId } from "@/types/algorithm";
import { download, fileName } from "@/storage/files";
import { cx } from "@/utils/format";
import { QrCode } from "./qr-code";

const copy = (text: string, what: string) =>
  navigator.clipboard.writeText(text).then(
    () => showToast(`${what} copied.`),
    () => showToast("The browser did not allow copying. Select the text instead."),
  );

interface ShareDialogProps {
  session: Session;
  title: string;
  /** Notes that can be included. They are left out unless someone chooses otherwise. */
  notes?: readonly SharedNote[];
  onClose: () => void;
}

export function ShareDialog({ session, title, notes = [], onClose }: ShareDialogProps) {
  const [fromStart, setFromStart] = useState(false);
  const [withNotes, setWithNotes] = useState(false);
  const [isPresentation, setPresentation] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const field = useId();
  const isPlayground = session.kind === "playground";
  const hasStep = "step" in session && (session.step ?? 0) > 0;
  const shared: Session = {
    ...session,
    title: title.slice(0, 80),
    ...("step" in session && fromStart && { step: 0 }),
    ...(withNotes && notes.length > 0 && { notes: notes.slice(0, 50) }),
    ...(isPlayground && isPresentation && { present: true }),
  } as Session;
  const key = JSON.stringify(shared);

  useEffect(() => {
    let isCurrent = true;
    sessionLink(JSON.parse(key) as Session, window.location.origin).then(
      (url) => isCurrent && setLink(url),
      () => isCurrent && setLink(""),
    );
    return () => {
      isCurrent = false;
    };
  }, [key]);

  const isTooLong = link !== null && (link === "" || link.length > MAX_LINK_LENGTH);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;
  return (
    <Dialog title="Share" onClose={onClose}>
      <div className="space-y-5 text-sm">
        {(hasStep || isPlayground || notes.length > 0) && (
          <fieldset className="space-y-2">
            <legend className="mb-2 font-semibold">What the link contains</legend>
            {hasStep && (
              <Checkbox checked={fromStart} onChange={setFromStart}>
                Start at the first step instead of the current one
              </Checkbox>
            )}
            {isPlayground && (
              <Checkbox checked={isPresentation} onChange={setPresentation}>
                Open in presentation mode
              </Checkbox>
            )}
            {notes.length > 0 && (
              <Checkbox checked={withNotes} onChange={setWithNotes}>
                Include my {notes.length === 1 ? "note" : `${notes.length} notes`} on this algorithm
              </Checkbox>
            )}
          </fieldset>
        )}
        {isTooLong ? (
          <p role="status" className="leading-relaxed">
            This session is too large for a link that works everywhere. Download it as a file
            instead. It can be opened on the page for{" "}
            <Link href="/workspaces" className="font-medium text-secondary hover:underline">
              saved workspaces
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-2">
            <label htmlFor={field} className="font-semibold">
              Link
            </label>
            <div className="flex gap-2">
              <input
                id={field}
                readOnly
                value={link ?? "Creating the link"}
                onFocus={(e) => e.currentTarget.select()}
                className={cx(INPUT_CLASS, "h-9 min-w-0 flex-1 font-mono text-xs")}
              />
              <Button
                icon={Copy}
                variant="primary"
                disabled={!link}
                onClick={() => link && copy(link, "Link")}
                className="px-3"
              >
                Copy link
              </Button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {!isTooLong && (
            <>
              <Button
                icon={ExternalLink}
                disabled={!link}
                onClick={() => link && window.open(link, "_blank", "noopener")}
              >
                Open a copy
              </Button>
              <Button icon={QrIcon} aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>
                QR code
              </Button>
              {canShare && (
                <Button
                  icon={Share2}
                  disabled={!link}
                  // Closing the system dialog rejects the promise, which is not an error.
                  onClick={() =>
                    link && navigator.share({ title, url: link }).catch(() => undefined)
                  }
                >
                  Send to an app
                </Button>
              )}
            </>
          )}
          <Button
            icon={Download}
            onClick={() =>
              download(fileName(title, "algoscope.json"), sessionToFile(shared), "application/json")
            }
          >
            Download as a file
          </Button>
        </div>
        {showQr && link && !isTooLong && <QrCode text={link} />}
        {isPlayground && <Embed algorithm={session.algorithm} link={isTooLong ? null : link} />}
        <p className="rounded-lg bg-raised px-3 py-2.5 leading-relaxed text-muted">
          Everyone with the link can see the input it contains, so do not put private data into it.
          The data is part of the link itself and is not stored on a server.
        </p>
      </div>
    </Dialog>
  );
}

function Embed({ algorithm, link }: { algorithm: AlgorithmId; link: string | null }) {
  const field = useId();
  const [withInput, setWithInput] = useState(true);
  const hash = withInput && link ? new URL(link).hash : "";
  const code = `<iframe src="${window.location.origin}/embed/${algorithm}${hash}" title="${getEntry(algorithm).name} in AlgoScope" width="100%" height="560" style="border:0" loading="lazy"></iframe>`;
  return (
    <details className="rounded-lg border">
      <summary className="cursor-pointer px-3 py-2 font-medium hover:bg-raised">
        Embed on a website
      </summary>
      <div className="space-y-2 border-t p-3">
        <Checkbox checked={withInput} onChange={setWithInput}>
          Start with this input instead of the example
        </Checkbox>
        <label htmlFor={field} className="block font-medium">
          HTML code
        </label>
        <textarea
          id={field}
          readOnly
          rows={4}
          value={code}
          onFocus={(e) => e.currentTarget.select()}
          className={cx(INPUT_CLASS, "w-full py-1.5 font-mono text-xs")}
        />
        <Button icon={Copy} onClick={() => void copy(code, "Embed code")}>
          Copy embed code
        </Button>
      </div>
    </details>
  );
}
