"use client";

import { useState, type ReactNode } from "react";
import { endClosestMatchAction, reportClosestMatchAction } from "@/app/actions";
import { ListenerAvatar } from "@/components/ListenerAvatar";
import { NotTwinTag } from "@/components/NotTwinTag";
import { SupporterBadge } from "@/components/SupporterBadge";
import type { CardMusic } from "@/lib/closest";
import { listenTimeLabel, signLabel } from "@/lib/text";
import type { ClosestMatchView } from "@/server/closest";

/** Someone I picked who picked me back: their contacts, a match code and a first message. */
export function ClosestMatchCard({ match }: { match: ClosestMatchView }) {
  const [copied, setCopied] = useState<string | null>(null);
  const { person } = match;

  async function copy(text: string, what: string) {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <li className="card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <ListenerAvatar avatarUrl={person.avatarUrl} isSupporter={person.isSupporter} />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">You both picked each other</span>
            <NotTwinTag />
            {person.isSupporter && <SupporterBadge />}
          </div>
          <p className="text-sm text-white/70">
            {person.age} · {signLabel(person.sign)} · {person.distance}
          </p>
        </div>
      </div>

      {/* Picking can start from either side, so say how close it is both ways. */}
      <dl className="grid grid-cols-2 gap-2">
        <Fit label="They fit your card" score={person.closeness} />
        {person.youFit !== undefined && <Fit label="You fit their card" score={person.youFit} />}
      </dl>

      {match.music && <TheirMusic music={match.music} inCommon={match.inCommon} />}

      <ul className="flex flex-col gap-2">
        {match.contacts.map((c) => (
          <li key={`${c.platform}-${c.display}`} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-3">
            <div className="flex min-w-0 flex-col">
              <span className="label flex items-center gap-2">
                {c.label}
                {c.isPreferred && <span className="rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-ink">PREFERRED</span>}
              </span>
              <span className="value truncate">{c.display}</span>
            </div>
            {c.url ? (
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="pill pill-primary min-h-10 shrink-0 px-5 text-sm">
                Open
              </a>
            ) : (
              <button onClick={() => copy(c.display, c.display)} className="pill pill-secondary min-h-10 shrink-0 px-5 text-sm">
                {copied === c.display ? "Copied ✓" : "Copy"}
              </button>
            )}
          </li>
        ))}
      </ul>
      {match.note && (
        <p className="text-sm text-white/80">
          <span className="label block pb-1">Their note</span>&ldquo;{match.note}&rdquo;
        </p>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="label">Match code</span>
          <span className="value whitespace-nowrap tracking-wider">{match.code}</span>
        </div>
        <p className="rounded-xl bg-surface-2 p-3 text-sm leading-relaxed text-white/85">{match.firstMessage}</p>
        <button onClick={() => copy(match.firstMessage, "message")} className="pill pill-secondary min-h-10 self-start text-sm">
          {copied === "message" ? "Copied ✓" : "Copy message"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <form action={endClosestMatchAction} onSubmit={(e) => !confirm("Unmatch? You won't see each other again.") && e.preventDefault()}>
          <input type="hidden" name="matchId" value={match.id} />
          <button className="pill pill-ghost min-h-9 text-sm">Unmatch</button>
        </form>
        <details className="flex-1">
          <summary className="pill pill-ghost min-h-9 cursor-pointer text-sm text-coral/80 hover:text-coral">Report</summary>
          <form action={reportClosestMatchAction} className="mt-2 flex flex-col gap-2">
            <input type="hidden" name="matchId" value={match.id} />
            <label className="label" htmlFor={`reason-${match.id}`}>
              What&rsquo;s wrong? Their contacts will be hidden and we&rsquo;ll review it.
            </label>
            <textarea id={`reason-${match.id}`} name="reason" maxLength={500} className="field min-h-20 font-sans font-medium text-white" />
            <button className="pill w-full border border-coral text-coral hover:bg-coral/10">Report and hide</button>
          </form>
        </details>
      </div>
    </li>
  );
}

function Fit({ label, score }: { label: string; score: number }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-surface-2 px-3 py-2.5">
      <dt className="text-xs text-white/60">{label}</dt>
      <dd className="value text-lg">{score}%</dd>
    </div>
  );
}

/** What they listen to, from their Wrapped card: something to talk about. */
function TheirMusic({ music, inCommon }: { music: CardMusic; inCommon: string[] }) {
  const { artistPath, song, genre, listeningAge, listenTime } = music;
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-surface-2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-semibold">Their music</h3>
        <span className="text-xs text-muted">from their Wrapped card</span>
      </div>

      {inCommon.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-white/60">You both like</span>
          {inCommon.map((name) => (
            <span key={name} className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-ink">
              {name}
            </span>
          ))}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {artistPath && (
          <MusicFact label="Artist path" span>
            {artistPath[0]} <span className="text-white/50">→</span> {artistPath[1]}
          </MusicFact>
        )}
        {song && (
          <MusicFact label="On repeat" span>
            {song.title}
            {song.artist && <span className="font-sans font-medium text-white/70"> by {song.artist}</span>}
            {song.plays && <span className="font-sans font-medium text-white/50"> · {song.plays}+ plays</span>}
          </MusicFact>
        )}
        {genre && <MusicFact label="Top genre">{genre}</MusicFact>}
        {listeningAge && <MusicFact label="Listening age">{listeningAge}s</MusicFact>}
        {listenTime && <MusicFact label="Usually listens">{listenTimeLabel(listenTime)}</MusicFact>}
      </dl>
    </section>
  );
}

function MusicFact({ label, span, children }: { label: string; span?: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${span ? "col-span-2" : ""}`}>
      <dt className="text-xs text-white/60">{label}</dt>
      <dd className="value break-words text-[0.95rem] leading-snug">{children}</dd>
    </div>
  );
}
