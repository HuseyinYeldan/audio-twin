import Link from "next/link";
import { PLUS_PLAN_NAME, PLUS_PRICE_USD } from "@/lib/constants";
import { signLabel } from "@/lib/text";
import type { Sign, TasteRarity, TwinCard } from "@/lib/types";

function pctLabel(count: number, total: number): string {
  if (total <= 0) return "—";
  if (count <= 1) return "1 of 1 (Unique!)";
  const pct = (count / total) * 100;
  if (pct < 0.1) return "Top 0.1% rarest";
  if (pct < 1) return `${pct.toFixed(1)}% of cards`;
  return `${Math.round(pct)}% of cards`;
}

interface Props {
  card: TwinCard;
  self: { age: number; sign: Sign };
  rarity: TasteRarity;
  unlocked: boolean;
  checkoutHref?: string;
}

/**
 * Live Taste Rarity Analytics computed across all TwinFinder cards.
 * Free users see the real total + "looking for someone like you" hook, with
 * detailed artist/genre/song rarity blurred behind the Plus upgrade CTA.
 */
export function TasteRarityCard({ card, self, rarity, unlocked, checkoutHref = "/api/checkout/polar" }: Props) {
  const total = Math.max(1, rarity.totalCards);
  const rows: Array<{ label: string; value: string; count: number; badge: string }> = [];

  if (card.artistA && card.artistB) {
    rows.push({
      label: "Artist bridge",
      value: `${card.artistA} → ${card.artistB}`,
      count: rarity.artistBridgeCount,
      badge: pctLabel(rarity.artistBridgeCount, total),
    });
  }
  if (card.artistA) {
    rows.push({
      label: "Featured artist",
      value: card.artistA,
      count: rarity.artistACount,
      badge: pctLabel(rarity.artistACount, total),
    });
  }
  if (card.genre) {
    rows.push({
      label: "Top genre",
      value: card.genre,
      count: rarity.genreCount,
      badge: pctLabel(rarity.genreCount, total),
    });
  }
  if (card.songTitle) {
    rows.push({
      label: "On-repeat track",
      value: card.songTitle,
      count: rarity.songCount,
      badge: pctLabel(rarity.songCount, total),
    });
  }
  if (card.listeningAgeDecade !== null) {
    rows.push({
      label: "Listening age",
      value: `${card.listeningAgeDecade}s`,
      count: rarity.listeningAgeCount,
      badge: pctLabel(rarity.listeningAgeCount, total),
    });
  }

  return (
    <section className="card flex flex-col gap-4 p-5 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="display text-lg text-white">Taste Rarity Analytics</h2>
          <p className="text-xs text-muted">Live across {rarity.totalCards.toLocaleString()} Wrapped cards</p>
        </div>
        {unlocked ? (
          <span className="rounded-full bg-lime/15 px-2.5 py-0.5 text-[11px] font-bold text-lime">PLUS UNLOCKED</span>
        ) : (
          <span className="rounded-full border border-lime/40 bg-lime/10 px-2.5 py-0.5 text-[11px] font-semibold text-lime">
            {PLUS_PLAN_NAME}
          </span>
        )}
      </div>

      {/* Always-visible live social hook: how many cards describe someone with your age + sign */}
      <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-white/65">
            Cards looking for a {self.age}-year-old {signLabel(self.sign)}
          </span>
          <span className="text-sm font-semibold text-white">
            {rarity.lookingForMeCount > 0
              ? `${rarity.lookingForMeCount.toLocaleString()} searching right now`
              : "None yet — check back soon"}
          </span>
        </div>
        <span className="value text-2xl">{rarity.lookingForMeCount}</span>
      </div>

      {rows.length > 0 && (
        <div className="relative">
          <ul
            className={`flex flex-col divide-y divide-line ${unlocked ? "" : "pointer-events-none select-none blur-sm opacity-70"}`}
            aria-hidden={!unlocked}
          >
            {rows.map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="flex min-w-0 flex-col">
                  <span className="text-xs text-muted">{r.label}</span>
                  <span className="truncate font-semibold text-white">{r.value}</span>
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <span className="text-xs font-bold text-lime">{unlocked ? r.badge : "Top 0.8%"}</span>
                  <span className="text-[11px] text-muted">
                    {unlocked ? `${r.count.toLocaleString()} ${r.count === 1 ? "card" : "cards"}` : "••• cards"}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          {!unlocked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-ink/45 p-4 text-center backdrop-blur-[2px]">
              <p className="text-sm font-semibold text-white">See how rare your music profile really is</p>
              <Link href={checkoutHref} className="pill pill-lime min-h-10 px-5 text-sm font-extrabold">
                Unlock {PLUS_PLAN_NAME} · {PLUS_PRICE_USD} →
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
