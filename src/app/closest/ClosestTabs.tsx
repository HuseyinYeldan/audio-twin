"use client";

import { useState } from "react";
import { ListenerAvatar } from "@/components/ListenerAvatar";
import { NotTwinTag } from "@/components/NotTwinTag";
import { SupporterBadge } from "@/components/SupporterBadge";
import { signLabel } from "@/lib/text";
import type { ClosestPerson } from "@/server/closest";
import { PickButton } from "./PickButton";

interface Props {
  closestPeople: ClosestPerson[];
  musicPeople: ClosestPerson[];
  openPicks: number;
  maxPicks: number;
}

/** Tabbed discovery lists for TwinFinder Plus users: Card Closeness & Music-Taste Overlap. */
export function ClosestTabs({ closestPeople, musicPeople, openPicks, maxPicks }: Props) {
  const [tab, setTab] = useState<"closest" | "music">(
    closestPeople.length === 0 && musicPeople.length > 0 ? "music" : "closest",
  );

  const list = tab === "closest" ? closestPeople : musicPeople;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Discovery lists">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "closest"}
            onClick={() => setTab("closest")}
            className={`chip ${tab === "closest" ? "!border-lime !bg-lime !text-ink" : ""}`}
          >
            Closest to card ({closestPeople.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "music"}
            onClick={() => setTab("music")}
            className={`chip ${tab === "music" ? "!border-lime !bg-lime !text-ink" : ""}`}
          >
            Music overlap ({musicPeople.length})
          </button>
        </div>
        <span className="text-xs text-muted">
          {openPicks}/{maxPicks} requests
        </span>
      </div>

      {list.length === 0 ? (
        <p className="card p-5 text-sm text-white/70">
          {tab === "closest"
            ? "Nobody close to your card has turned this on yet. Check the Music overlap tab or check back soon."
            : "No opted-in listeners share your card's artists, genre, or song yet. More listeners join every minute."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((person) => (
            <li key={`${tab}-${person.id}`} className="card flex items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <ListenerAvatar avatarUrl={person.avatarUrl} isSupporter={person.isSupporter} />
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="value text-lg">
                      {tab === "music" && person.musicScore !== undefined
                        ? `${person.musicScore}% music fit`
                        : `${person.closeness}% close`}
                    </span>
                    <NotTwinTag />
                    {person.isSupporter && <SupporterBadge />}
                  </div>
                  <span className="text-sm text-white/80">
                    <span className={person.ageOk ? "text-lime" : undefined}>Age {person.age}</span> ·{" "}
                    <span className={person.signOk ? "text-lime" : undefined}>{signLabel(person.sign)}</span> ·{" "}
                    {person.distance}
                  </span>
                  {tab === "music" && person.musicTags && person.musicTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {person.musicTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-lime/35 bg-lime/10 px-2.5 py-0.5 text-[11px] font-semibold text-lime"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <PickButton personId={person.id} picked={person.picked} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
