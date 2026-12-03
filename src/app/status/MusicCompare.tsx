import type { MusicRow } from "@/lib/matching";

/**
 * Their Wrapped music next to mine. Matching checks age, sign, join date and
 * place, not music, so this is how someone tells whether it's really them.
 */
export function MusicCompare({
  rows,
  inCommon,
  fit,
}: {
  rows: MusicRow[];
  inCommon: string[];
  fit: "both" | "mine" | "theirs";
}) {
  if (rows.length === 0) return null;
  const sameCount = rows.filter((r) => r.same).length;
  const compared = rows.filter((r) => r.same !== null).length;

  return (
    <section className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-semibold">Their music vs yours</h2>
        {compared > 0 && (
          <span className={`text-xs font-semibold ${sameCount > 0 ? "text-lime" : "text-white/60"}`}>
            {sameCount} of {compared} the same
          </span>
        )}
      </div>
      <p className="-mt-2 text-sm text-white/70">
        {fit === "theirs"
          ? "From both Wrapped cards. Their card is about their twin: if that's you, you'll know this music."
          : "From both Wrapped cards. Real twins' cards usually show the same artists, but Spotify doesn't always pair people both ways."}
      </p>

      {/* Names both cards mention, worth it when the rows themselves don't already line up. */}
      {inCommon.length > 0 && rows.some((r) => !r.same) && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-white/60">On both cards</span>
          {inCommon.map((name) => (
            <span key={name} className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-ink">
              {name}
            </span>
          ))}
        </div>
      )}

      <ul className="flex flex-col divide-y divide-line">
        {rows.map((row) => (
          <li key={row.label} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-3">
              <span className="label">{row.label}</span>
              {row.same !== null && (
                <span className={`text-xs font-semibold ${row.same ? "text-lime" : "text-white/50"}`}>
                  {row.same ? "Same ✓" : "Different"}
                </span>
              )}
            </div>
            {row.same ? (
              <span className="value break-words leading-snug text-lime">{row.theirs}</span>
            ) : (
              <dl className="grid grid-cols-[3.25rem_1fr] gap-x-2 gap-y-1 text-sm">
                <dt className="text-white/50">Theirs</dt>
                <dd className="break-words font-semibold text-white">{row.theirs ?? <Missing />}</dd>
                <dt className="text-white/50">Yours</dt>
                <dd className="break-words text-white/75">{row.yours ?? <Missing />}</dd>
              </dl>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Missing() {
  return <span className="font-normal text-white/40">not on the card</span>;
}
