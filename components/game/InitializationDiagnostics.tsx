import { useState } from "react";
import { useGame } from "@/game/state";
import { formatInitializationDiagnostics } from "@/game/diagnostics";
import { Button } from "@/components/ui/button";

/** Temporary troubleshooting panel, shared by welcome and game screens. */
export function InitializationDiagnostics() {
  const { initializationDiagnostics, authLoading, retryAuth } = useGame();
  const [copyStatus, setCopyStatus] = useState("");
  if (!initializationDiagnostics.length) return null;
  const details = formatInitializationDiagnostics(initializationDiagnostics);
  return (
    <section role="alert" aria-label="Player initialization error" className="gold-card relative z-50 mb-4 rounded-2xl border border-primary/40 p-4">
      <h2 className="text-sm font-bold text-primary">Arena loading error</h2>
      <p className="mt-1 text-xs text-muted-foreground">Temporary diagnostics. Send a screenshot or copy these details. Sensitive values are hidden.</p>
      <pre className="mt-3 max-h-[45dvh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-background/80 p-3 text-[11px] leading-relaxed text-foreground">{details}</pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={authLoading} onClick={() => { setCopyStatus(""); void retryAuth(); }}>{authLoading ? "Retrying…" : "Retry"}</Button>
        <Button type="button" size="sm" variant="outline" onClick={async () => {
          try { await navigator.clipboard.writeText(details); setCopyStatus("Error details copied."); }
          catch { setCopyStatus("Copy is unavailable. Please send a screenshot instead."); }
        }}>Copy error details</Button>
      </div>
      {copyStatus && <p role="status" className="mt-2 text-xs text-muted-foreground">{copyStatus}</p>}
    </section>
  );
}
