const PAGEISLE_URL = "https://pageisle.com?utm_source=twinfinder&utm_medium=sponsor_video&utm_campaign=status_card";

/**
 * Clickable sponsor card for Pageisle (the creator's other project), shown
 * under Closest on /status. Video is compressed to ~448 KB with muted inline
 * autoplay so it plays cleanly on iOS/Android without blowing bandwidth.
 */
export function PageisleSponsor({ className = "" }: { className?: string }) {
  return (
    <a
      href={PAGEISLE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`card group flex w-full flex-col gap-3 p-4 text-left transition-colors hover:border-lime/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${className}`}
      aria-label="Sponsor: Pageisle — Build the room your mind lives in. Opens pageisle.com in a new tab."
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
              Sponsor · By the creator
            </span>
            <span className="font-semibold text-white">Pageisle</span>
          </div>
          <span className="truncate text-xs text-white/70">Build the room your mind lives in.</span>
        </div>
        <span className="shrink-0 text-xs font-semibold text-lime transition-transform group-hover:translate-x-0.5">
          pageisle.com ↗
        </span>
      </div>

      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line bg-ink">
        <video
          src="/sponsors/pageisle-ad.mp4"
          poster="/sponsors/pageisle-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
        />
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm transition-colors group-hover:bg-lime group-hover:text-ink">
          Try Pageisle free ↗
        </span>
      </div>
    </a>
  );
}
