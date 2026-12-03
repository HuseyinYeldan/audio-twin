"use client";

import { useState, useTransition } from "react";
import { dismissReportAction, removeReportedUserAction } from "@/app/actions";

/** Dismiss a report, or remove the reported person (asks first: it can't be undone). */
export function ReportActions({ reportId, canRemove }: { reportId: string; canRemove: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const form = () => {
    const data = new FormData();
    data.set("reportId", reportId);
    return data;
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <button
          disabled={pending}
          onClick={() => startTransition(() => dismissReportAction(form()))}
          className="pill pill-ghost min-h-9 text-sm disabled:opacity-50"
        >
          Dismiss
        </button>
        {canRemove && (
          <button
            disabled={pending}
            onClick={() => {
              if (!confirm("Remove this person? Their account, card, contacts and matches are deleted for good.")) return;
              startTransition(async () => {
                setError(null);
                const result = await removeReportedUserAction(form());
                if (!result.ok) setError(result.error);
              });
            }}
            className="pill min-h-9 border border-coral text-sm text-coral hover:bg-coral/10 disabled:opacity-50"
          >
            {pending ? "Working…" : "Remove user"}
          </button>
        )}
      </div>
      {error && <span className="text-xs text-coral">{error}</span>}
    </div>
  );
}
