"use client";

import { useState } from "react";

type Format = "csv" | "txt";

/** Downloads all registered account emails via the admin-only export route. */
export function ExportEmailsButton() {
  const [busy, setBusy] = useState<Format | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function download(format: Format) {
    setBusy(format);
    setStatus(null);
    try {
      const res = await fetch(`/admin/emails?format=${format}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const countHeader = res.headers.get("X-Export-Count");
      const count = countHeader === null ? NaN : Number(countHeader);
      const match = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `user-emails.${format}`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      if (Number.isFinite(count)) {
        setStatus(
          count === 0
            ? "No user emails to export."
            : `Exported ${count} ${count === 1 ? "email" : "emails"} (${format.toUpperCase()}).`,
        );
      } else {
        setStatus(`Exported (${format.toUpperCase()}).`);
      }
    } catch {
      setStatus("That didn't work. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <span className="flex flex-col gap-0.5">
        <span className="font-semibold">Export user emails</span>
        <span className="text-xs text-muted">
          {status ?? "Downloads registered account emails as a file. Never shown on the page."}
        </span>
      </span>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => download("csv")}
          className="pill pill-secondary min-h-10 text-sm disabled:opacity-50"
        >
          {busy === "csv" ? "Exporting…" : "Export CSV"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => download("txt")}
          className="pill pill-ghost min-h-10 text-sm disabled:opacity-50"
        >
          {busy === "txt" ? "Exporting…" : "TXT"}
        </button>
      </div>
    </div>
  );
}
