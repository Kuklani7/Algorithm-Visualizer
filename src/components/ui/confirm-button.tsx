"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "./button";
import { Dialog } from "./dialog";

/** A button for something that cannot be undone. It asks first. */
export function ConfirmButton({
  icon,
  label,
  question,
  confirmLabel,
  disabled,
  onConfirm,
}: {
  icon: LucideIcon;
  label: string;
  question: string;
  confirmLabel: string;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [isAsking, setAsking] = useState(false);
  return (
    <>
      <Button icon={icon} disabled={disabled} onClick={() => setAsking(true)}>
        {label}
      </Button>
      {isAsking && (
        <Dialog title={label} onClose={() => setAsking(false)}>
          <p className="text-sm leading-relaxed">{question}</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button autoFocus onClick={() => setAsking(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setAsking(false);
                onConfirm();
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
