import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyTrackingCodeProps {
  trackingCode: string;
  showCode?: boolean;
}

async function writeToClipboard(value: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Try the selection-based fallback below when clipboard permission is unavailable.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand?.("copy") ?? false;
  textarea.remove();
  if (!copied) throw new Error("Clipboard access is unavailable");
}

export function CopyTrackingCode({ trackingCode, showCode = true }: CopyTrackingCodeProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setState("idle");
  }, [trackingCode]);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  async function copyCode() {
    if (!trackingCode) return;
    try {
      await writeToClipboard(trackingCode);
      setState("copied");
    } catch {
      setState("failed");
    }
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setState("idle"), 2000);
  }

  const label = state === "copied" ? "Copied" : state === "failed" ? "Try again" : "Copy";

  return (
    <span className="adm-tracking-copy">
      {showCode && <strong>{trackingCode}</strong>}
      <button
        type="button"
        className="adm-btn adm-btn-outline adm-btn-sm adm-copy-tracking-btn"
        onClick={() => void copyCode()}
        disabled={!trackingCode}
        aria-label={`${label} tracking code ${trackingCode}`.trim()}
        title={`${label} tracking code`}
      >
        {state === "copied" ? <Check size={13} /> : <Copy size={13} />}
        <span>{label}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {state === "copied"
          ? `Tracking code ${trackingCode} copied to clipboard.`
          : state === "failed"
            ? "The tracking code could not be copied. Please try again."
            : ""}
      </span>
    </span>
  );
}
