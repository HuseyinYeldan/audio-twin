/** Lime-accented badge shown on TwinFinder Plus supporters. */
export function SupporterBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-lime/50 bg-lime/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-lime ${className}`}
    >
      <span aria-hidden>★</span> Supporter
    </span>
  );
}
