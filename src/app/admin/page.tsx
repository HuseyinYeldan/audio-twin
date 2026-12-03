import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { signLabel } from "@/lib/text";
import { requireAdmin } from "@/server/auth";
import { getAdminOverview, getAdminReports, type AdminMatchView, type AdminPersonView, type AdminReports, type AdminReportView } from "@/server/service";
import { ExportEmailsButton } from "./ExportEmailsButton";
import { RematchButton } from "./RematchButton";
import { ReportActions } from "./ReportActions";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-8">
      <h1 className="display text-3xl">Admin</h1>
      <Suspense fallback={<Loading label="Loading…" />}>
        <AdminBody />
      </Suspense>
    </div>
  );
}

async function AdminBody() {
  await requireAdmin();
  const [overview, reports] = await Promise.all([getAdminOverview(), getAdminReports()]);
  const totalMatches = Object.values(overview.matches).reduce((sum, n) => sum + n, 0);

  return (
    <>
      <ReportsSection reports={reports} />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Cards" value={overview.submissions.searching + overview.submissions.matched} />
        <Stat label="Searching" value={overview.submissions.searching} />
        <Stat label="Matches" value={totalMatches} />
        <Stat label="Revealed" value={overview.matches.revealed} />
      </section>

      <p className="text-xs text-muted">
        By status: {Object.entries(overview.matches).map(([status, n]) => `${status} ${n}`).join(" · ")}. Contacts and
        accounts are never shown here: only the match sees them.
      </p>

      <RematchButton />
      <ExportEmailsButton />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Closest on" value={overview.closest.optedIn} />
        <Stat label="Not Twin matches" value={overview.closest.matches.active} />
        <Stat label="Unmatched" value={overview.closest.matches.ended} />
        <Stat label="Reported (Not Twin)" value={overview.closest.matches.reported} />
      </section>

      {overview.recent.length === 0 ? (
        <p className="card p-5 text-sm text-white/70">No matches yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {overview.recent.map((match) => (
            <MatchRow key={match.id} match={match} />
          ))}
        </ul>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card flex flex-col gap-1 p-4">
      <span className="label">{label}</span>
      <span className="value text-2xl">{value}</span>
    </div>
  );
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

function MatchRow({ match }: { match: AdminMatchView }) {
  return (
    <li className="card flex flex-col gap-3 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`pill min-h-7 px-3 text-xs ${match.kind === "mutual" ? "pill-secondary" : "pill-ghost"}`}>
          {match.kind === "mutual" ? "Mutual" : "One-way"}
        </span>
        <span className="font-semibold">Score {match.score}</span>
        <span className="text-white/70">{match.status}</span>
        <span className="text-white/50">
          accepted {match.accepted.filter(Boolean).length}/2 · {dateTime.format(new Date(match.createdAt))} UTC
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {match.cards.map((card, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            <span className="label">{i === 0 ? "A's card" : "B's card"}</span>
            {card ? (
              <span>
                {card.age} · {signLabel(card.sign)} · near {card.place}
                {card.edits > 0 && <span className="text-white/50"> · {card.edits} edited</span>}
              </span>
            ) : (
              <span className="text-white/50">Deleted</span>
            )}
          </div>
        ))}
      </div>

      {match.checks.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {match.checks.map((check) => (
            <li key={check.label} className={check.ok ? "text-lime" : "text-white/50"}>
              {check.label}: {check.value} {check.ok ? "✓" : "–"}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}


function ReportsSection({ reports }: { reports: AdminReports }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="display text-2xl">
        Reports <span className="text-white/50">({reports.open.length} open)</span>
      </h2>
      {reports.open.length === 0 ? (
        <p className="card p-5 text-sm text-white/70">Nothing to review.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.open.map((report) => (
            <ReportRow key={report.id} report={report} />
          ))}
        </ul>
      )}
      {reports.resolved.length > 0 && (
        <details className="flex flex-col gap-3">
          <summary className="cursor-pointer text-sm text-muted">Recently handled ({reports.resolved.length})</summary>
          <ul className="mt-3 flex flex-col gap-3">
            {reports.resolved.map((report) => (
              <ReportRow key={report.id} report={report} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

const KIND_LABEL = { twin: "Twin match", closest: "Not Twin match" } as const;

function ReportRow({ report }: { report: AdminReportView }) {
  const open = report.resolvedAt === null;
  return (
    <li className={`card flex flex-col gap-3 p-4 text-sm ${open ? "" : "opacity-70"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="pill pill-ghost min-h-7 px-3 text-xs">{report.kind ? KIND_LABEL[report.kind] : "Match deleted"}</span>
        {report.matchStatus && <span className="text-white/70">match {report.matchStatus}</span>}
        <span className="text-white/50">reported {dateTime.format(new Date(report.createdAt))} UTC</span>
        {report.reportedTimes > 1 && (
          <span className="pill min-h-7 border border-coral px-3 text-xs text-coral">{report.reportedTimes} open reports</span>
        )}
        {report.resolution && (
          <span className="text-white/50">
            · {report.resolution} {report.resolvedAt && dateTime.format(new Date(report.resolvedAt))}
          </span>
        )}
      </div>

      <blockquote className="border-l-2 border-coral/60 pl-3 whitespace-pre-wrap break-words">{report.reason}</blockquote>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid flex-1 gap-2 sm:grid-cols-2">
          <Person label="Reported" person={report.reported} />
          <Person label="Reporter" person={report.reporter} />
        </div>
        {open && <ReportActions reportId={report.id} canRemove={report.reported !== null} />}
      </div>
    </li>
  );
}

function Person({ label, person }: { label: string; person: AdminPersonView | null }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="label">{label}</span>
      {person ? (
        <span>
          {person.age} · {signLabel(person.sign)} · {person.place}
        </span>
      ) : (
        <span className="text-white/50">Deleted</span>
      )}
    </div>
  );
}
