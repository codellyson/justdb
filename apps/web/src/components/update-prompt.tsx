
import { useEffect, useState } from "react";
import { Button } from "./ui/button";

// Soft update prompt — appears once per session in the Tauri webview when
// tauri-plugin-updater finds a newer release manifest. Installing never
// restarts on its own: the user picks when, so open work is not lost.
// (On Windows the installer closes the app itself.)
//
// No-op outside Tauri. Failures in check() are swallowed (logged to console)
// so a missing manifest, network blip, or pubkey mismatch doesn't break the
// app — the user just doesn't see a prompt.

interface UpdateHandle {
  version: string;
  body?: string;
  downloadAndInstall: (
    onEvent?: (e: {
      event: "Started" | "Progress" | "Finished";
      data?: { contentLength?: number; chunkLength?: number };
    }) => void,
  ) => Promise<void>;
}

type State =
  | { kind: "hidden" }
  | { kind: "available"; version: string }
  | { kind: "downloading"; version: string; pct: number | null }
  | { kind: "ready"; version: string }
  | { kind: "error" };

export function UpdatePrompt() {
  const [state, setState] = useState<State>({ kind: "hidden" });
  const [update, setUpdate] = useState<UpdateHandle | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("__TAURI_INTERNALS__" in window)) return;
    let cancelled = false;
    (async () => {
      try {
        const mod = await import("@tauri-apps/plugin-updater");
        const u = await mod.check();
        if (cancelled || !u) return;
        setUpdate(u as unknown as UpdateHandle);
        setState({ kind: "available", version: u.version });
      } catch (e) {
        console.warn("[update-check]", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const install = async () => {
    if (!update) return;
    setState({ kind: "downloading", version: update.version, pct: null });
    try {
      let total = 0;
      let got = 0;
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") total = event.data?.contentLength ?? 0;
        if (event.event === "Progress") {
          got += event.data?.chunkLength ?? 0;
          const pct = total > 0 ? Math.min(100, Math.round((got / total) * 100)) : null;
          setState((prev) =>
            prev.kind === "downloading" ? { ...prev, pct } : prev,
          );
        }
      });
      setState({ kind: "ready", version: update.version });
    } catch (e) {
      console.warn("[update-install]", e);
      setState({ kind: "error" });
    }
  };

  const restart = async () => {
    const { relaunch } = await import("@tauri-apps/plugin-process");
    await relaunch();
  };

  const hide = () => setState({ kind: "hidden" });

  if (state.kind === "hidden") return null;

  const [title, text] =
    state.kind === "available"
      ? [`JustDB ${state.version} is available`, "It installs in the background. You choose when to restart."]
      : state.kind === "downloading"
        ? [`Installing JustDB ${state.version}`, state.pct === null ? "Starting download…" : `Downloading… ${state.pct}%`]
        : state.kind === "ready"
          ? ["Update installed", `Restart JustDB to use ${state.version}. Save any open work first.`]
          : ["Update failed", "JustDB couldn't download the update. Check your connection and try again."];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 w-80 rounded-lg border border-border bg-bg-secondary p-4 shadow-xl"
    >
      <p className={`text-sm font-medium ${state.kind === "error" ? "text-danger" : "text-primary"}`}>
        {title}
      </p>
      <p className="mt-1 text-sm text-secondary wrap-anywhere">{text}</p>

      {state.kind === "downloading" && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-border">
          <div
            className={`h-full rounded-full bg-accent transition-[width] ${state.pct === null ? "w-1/4 animate-pulse" : ""}`}
            style={state.pct === null ? undefined : { width: `${state.pct}%` }}
          />
        </div>
      )}

      {state.kind !== "downloading" && (
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={hide}>
            {state.kind === "error" ? "Dismiss" : "Later"}
          </Button>
          {state.kind === "available" && (
            <Button size="sm" onClick={install}>Install update</Button>
          )}
          {state.kind === "ready" && (
            <Button size="sm" onClick={restart}>Restart now</Button>
          )}
          {state.kind === "error" && (
            <Button size="sm" onClick={install}>Try again</Button>
          )}
        </div>
      )}
    </div>
  );
}
