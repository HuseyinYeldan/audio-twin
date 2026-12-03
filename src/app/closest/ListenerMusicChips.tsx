import type { ListenerMusic, MusicItem } from "@/lib/closest";

/** Their Wrapped music on a list row; anything also on your card is lime. */
export function ListenerMusicChips({ music }: { music: ListenerMusic | null }) {
  if (!music) return null;
  const { artistPath, genre, song } = music;
  return (
    <ul className="flex flex-wrap items-center gap-1.5 pt-1" aria-label="Their Wrapped music">
      {artistPath && (
        <li className="flex min-w-0 max-w-full flex-wrap items-center gap-1">
          <Chip item={artistPath[0]} />
          <span className="text-xs text-white/40" aria-label="to">
            →
          </span>
          <Chip item={artistPath[1]} />
        </li>
      )}
      {genre && (
        <li>
          <Chip item={genre} />
        </li>
      )}
      {song && (
        <li className="min-w-0 max-w-full">
          <Chip item={song} prefix="♪ " suffix={song.artist ? ` · ${song.artist}` : ""} />
        </li>
      )}
    </ul>
  );
}

function Chip({ item, prefix = "", suffix = "" }: { item: MusicItem; prefix?: string; suffix?: string }) {
  return (
    <span
      title={item.shared ? "On your card too" : undefined}
      className={`inline-block max-w-full truncate rounded-full border px-2.5 py-0.5 align-middle text-[11px] font-semibold ${
        item.shared ? "border-lime/40 bg-lime/15 text-lime" : "border-line bg-white/5 text-white/75"
      }`}
    >
      {prefix}
      {item.name}
      {suffix}
      {item.shared && <span className="sr-only"> (on your card too)</span>}
    </span>
  );
}
