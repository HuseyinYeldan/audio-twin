import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { closestOffAction, closestOnAction, demoUnlockPlusAction, toggleHideAvatarAction } from "@/app/actions";
import { ConfirmForm } from "@/components/ConfirmForm";
import { ListenerAvatar } from "@/components/ListenerAvatar";
import { Loading } from "@/components/Loading";
import { NotTwinTag } from "@/components/NotTwinTag";
import { SupporterBadge } from "@/components/SupporterBadge";
import { TasteRarityCard } from "@/components/TasteRarityCard";
import { WrappedShareCard } from "@/components/WrappedShareCard";
import { CLOSEST_MIN_AGE } from "@/lib/closest";
import { PLUS_PLAN_NAME, PLUS_PRICE_USD } from "@/lib/constants";
import { isDemoMode } from "@/lib/env";
import { cityLabel, signLabel } from "@/lib/text";
import type { TwinCard } from "@/lib/types";
import { requireUser } from "@/server/auth";
import { getClosestView, type ClosestPerson, type LockedClosestPreview } from "@/server/closest";
import { syncCheckoutSuccess } from "@/server/polar";
import { ClosestMatchCard } from "./ClosestMatchCard";
import { ClosestTabs } from "./ClosestTabs";
import { PickButton } from "./PickButton";

export const metadata: Metadata = { title: "Closest listeners", robots: { index: false, follow: true } };

const PLUS_PERKS = [
  "Everything in Free, forever — one-time payment, no recurring subscription",
  "Music-Taste Overlap Discovery: rank listeners by shared artists, top genres, shared songs, and listening-age decade",
  "Taste Rarity Analytics: live breakdown of how rare your artist bridge, genre, and listening profile are across TwinFinder",
  "Expanded compatibility limits: up to 50 closest listeners and 25 active requests",
  "High-resolution 9:16 Wrapped share cards and a Supporter badge on your profile",
];

export default function ClosestPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout_id?: string; checkout?: string; plus?: string }>;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-8">
      <Suspense fallback={<Loading label="Finding the closest listeners…" />}>
        <ClosestBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ClosestBody({
  searchParams,
}: {
  searchParams: Promise<{ checkout_id?: string; checkout?: string; plus?: string }>;
}) {
  const user = await requireUser("/closest");
  // Picks that crossed are connected while rendering, and returning checkouts verify live with Polar.
  await connection();
  const params = await searchParams;
  const justUnlocked = params.checkout_id ? await syncCheckoutSuccess(user.id, params.checkout_id) : false;

  const view = await getClosestView(user.id);
  if (view.state === "none") redirect("/find");

  if (view.state === "not_allowed") {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="display text-3xl">Closest listeners</h1>
        <p className="card p-5 text-sm text-white/80">
          Connecting with listeners who aren&rsquo;t your exact twin is restricted to people {CLOSEST_MIN_AGE} and
          over as a youth-safety precaution. Your free audio twin search keeps running as normal.
        </p>
        <BackLink />
      </section>
    );
  }

  if (view.state === "off") {
    return (
      <section className="flex flex-col gap-5">
        <Heading card={view.myCard} isPlus={view.isPlus} />
        <ul className="card flex flex-col gap-2 p-5 text-sm text-white/80">
          <li>• Turning this on is free — see how many listeners match your Wrapped card and music taste.</li>
          <li>
            • Others see your Google profile picture (blurred until they unlock {PLUS_PLAN_NAME}; you can hide it any
            time), age, star sign and approximate distance to their card&rsquo;s place. Never your city, name or
            contacts.
          </li>
          <li>
            • If someone picks you, you can match back for free. Unlock {PLUS_PLAN_NAME} ({PLUS_PRICE_USD} one-time) to
            unblur all lists, rank by shared music taste, and send up to 25 requests.
          </li>
          <li>• Your free audio twin search keeps running. You can turn this off any time.</li>
        </ul>
        <form action={closestOnAction}>
          <button className="pill pill-primary w-full text-lg">Turn on closest listeners</button>
        </form>
        <BackLink />
      </section>
    );
  }

  const totalFound = view.totalClosestCount + view.totalMusicOverlapCount;

  return (
    <section className="flex flex-col gap-7">
      <Heading card={view.myCard} isPlus={view.isPlus} />

      {justUnlocked && (
        <div className="card border-lime/60 bg-lime/10 p-4 text-sm text-white">
          <p className="font-semibold text-lime">★ Welcome to {PLUS_PLAN_NAME}!</p>
          <p className="mt-1 text-white/85">
            All closest listeners, Music-Taste Overlap Discovery, Taste Rarity Analytics, and 9:16 HD story cards are
            now unlocked on your account.
          </p>
        </div>
      )}

      {params.checkout === "error" && !view.isPlus && (
        <p className="card border-coral/60 p-4 text-sm text-coral">
          Could not start checkout right now. Please try again in a moment.
        </p>
      )}

      {view.matches.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="display text-xl">Matched</h2>
          <ul className="flex flex-col gap-3">
            {view.matches.map((match) => (
              <ClosestMatchCard key={match.id} match={match} />
            ))}
          </ul>
        </div>
      )}

      {view.pickedMe.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="display text-xl">Picked you</h2>
            <span className="rounded-full bg-lime/15 px-2.5 py-0.5 text-[11px] font-bold text-lime">Free match back</span>
          </div>
          <p className="text-sm text-white/70">
            They&rsquo;d like to connect. Match back for free to reveal each other&rsquo;s contacts and Wrapped music.
          </p>
          <ul className="flex flex-col gap-2">
            {view.pickedMe.map((person, idx) => (
              <PersonRow key={person.id} person={person} label="Match back" blurAvatar={!view.isPlus} seed={idx} />
            ))}
          </ul>
        </div>
      )}

      {view.isPlus ? (
        <ClosestTabs
          closestPeople={view.people}
          musicPeople={view.musicMatches}
          openPicks={view.openPicks}
          maxPicks={view.maxPicks}
        />
      ) : (
        <BlurredPaywall
          totalClosest={view.totalClosestCount}
          totalMusic={view.totalMusicOverlapCount}
          totalFound={totalFound}
          lockedClosest={view.lockedClosest}
          lockedMusic={view.lockedMusic}
        />
      )}

      <TasteRarityCard card={view.myCard} self={view.mySelf} rarity={view.rarity} unlocked={view.isPlus} />

      <WrappedShareCard card={view.myCard} rarity={view.rarity} unlocked={view.isPlus} />

      <div className="flex flex-col gap-2 border-t border-line pt-5">
        <form action={toggleHideAvatarAction}>
          <input type="hidden" name="hide" value={view.hideAvatar ? "0" : "1"} />
          <button className="pill pill-ghost w-full text-sm">
            {view.hideAvatar ? "Show my Google profile picture" : "Hide my Google profile picture"}
          </button>
        </form>
        <ConfirmForm action={closestOffAction} message="Stop showing you to others? Your open requests are cancelled.">
          <button className="pill pill-ghost w-full text-sm">Stop showing me to others</button>
        </ConfirmForm>
        <p className="text-center text-xs text-muted">
          Takes you out of everyone&rsquo;s list and cancels open requests. Matches stay until you unmatch.
        </p>
        <BackLink />
      </div>
    </section>
  );
}

function BlurredPaywall({
  totalClosest,
  totalMusic,
  totalFound,
  lockedClosest,
  lockedMusic,
}: {
  totalClosest: number;
  totalMusic: number;
  totalFound: number;
  lockedClosest: LockedClosestPreview[];
  lockedMusic: LockedClosestPreview[];
}) {
  const previews = lockedClosest.length > 0 ? lockedClosest : lockedMusic;
  const isMusicPreview = lockedClosest.length === 0 && lockedMusic.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="display text-xl">
          {totalFound > 0
            ? `${totalClosest} closest · ${totalMusic} music overlap`
            : "Closest & music-taste listeners"}
        </h2>
        <span className="rounded-full border border-lime/40 bg-lime/10 px-2.5 py-0.5 text-[11px] font-bold text-lime">
          {PLUS_PRICE_USD} one-time
        </span>
      </div>

      {/* Real count teaser + frosted blurred candidate cards */}
      <div className="relative overflow-hidden rounded-2xl border border-lime/35 bg-surface/75 p-4">
        <ul className="pointer-events-none flex select-none flex-col gap-2" aria-hidden="true">
          {(previews.length > 0
            ? previews
            : [
                { closeness: 94, sharedMusicCount: 2, isSupporter: true, hasAvatar: true },
                { closeness: 88, sharedMusicCount: 1, isSupporter: false, hasAvatar: true },
                { closeness: 82, sharedMusicCount: 2, isSupporter: false, hasAvatar: true },
                { closeness: 79, sharedMusicCount: 1, isSupporter: false, hasAvatar: true },
              ]
          ).map((item, idx) => (
            <li key={idx} className="card flex items-center justify-between gap-3 p-4 opacity-80">
              <div className="flex min-w-0 items-center gap-3">
                <ListenerAvatar locked isSupporter={item.isSupporter} seed={idx} />
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="value text-lg">
                      {isMusicPreview && item.musicScore !== undefined
                        ? `${item.musicScore}% music fit`
                        : `${item.closeness}% close`}
                    </span>
                    {item.sharedMusicCount > 0 && (
                      <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[10px] font-bold text-lime">
                        {item.sharedMusicCount} shared music {item.sharedMusicCount === 1 ? "tag" : "tags"}
                      </span>
                    )}
                    {item.isSupporter && <SupporterBadge />}
                  </div>
                  <span className="text-sm text-white/80 blur-sm">Age 24 · Leo · within 25 km of your card</span>
                </div>
              </div>
              <span className="pill pill-primary min-h-10 shrink-0 px-5 text-sm blur-[3px]">Match</span>
            </li>
          ))}
        </ul>

        {/* Frosted upgrade overlay */}
        <div className="relative z-10 -mt-32 flex flex-col gap-4 rounded-2xl border border-lime/50 bg-ink/95 p-5 shadow-[0_-24px_60px_rgb(14_14_14/0.95)] backdrop-blur-md">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold uppercase tracking-wider text-lime">
              {PLUS_PLAN_NAME} · {PLUS_PRICE_USD} one-time
            </span>
            <h3 className="display text-2xl text-white">
              {totalFound > 0
                ? `Unblur ${totalClosest} closest & ${totalMusic} music matches`
                : "Unlock closest & music-taste discovery"}
            </h3>
            <p className="text-xs text-white/70">
              Exact audio twin matching stays 100% free. Pay once to unlock every Closest &amp; Music-Taste feature
              forever — no subscription.
            </p>
          </div>

          <ul className="flex flex-col gap-2 text-xs leading-relaxed text-white/85">
            {PLUS_PERKS.map((perk) => (
              <li key={perk} className="flex gap-2">
                <span className="shrink-0 font-bold text-lime" aria-hidden>
                  ✓
                </span>
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2 pt-1">
            <Link href="/api/checkout/polar" className="pill pill-primary w-full text-base">
              Unlock {PLUS_PLAN_NAME} · {PLUS_PRICE_USD} one-time
            </Link>
            <p className="text-center text-[11px] text-muted">
              Secure one-time checkout via Polar.sh ·{" "}
              <Link href="/refunds" className="underline hover:text-white">
                14-day refund policy
              </Link>
            </p>
          </div>

          {isDemoMode() && (
            <form action={demoUnlockPlusAction} className="w-full">
              <button className="pill w-full border border-dashed border-warn text-sm text-warn hover:bg-warn/10">
                Demo: unlock {PLUS_PLAN_NAME}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function Heading({ card, isPlus }: { card: TwinCard; isPlus: boolean }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <NotTwinTag />
        {isPlus && <SupporterBadge />}
      </div>
      <h1 className="display text-3xl">Your closest listeners</h1>
      <p className="text-sm leading-relaxed text-white/70">
        These listeners are <strong className="text-white">not your exact audio twin</strong>. They&rsquo;re opted-in
        listeners whose card details or Wrapped music taste come closest to yours ({card.age}, {signLabel(card.sign)},
        near {cityLabel(card.city)}). Contacts and music are only shared when you both choose to connect.
      </p>
    </header>
  );
}

function PersonRow({
  person,
  label,
  blurAvatar = false,
  seed = 0,
}: {
  person: ClosestPerson;
  label?: string;
  blurAvatar?: boolean;
  seed?: number;
}) {
  return (
    <li className="card flex items-center justify-between gap-3 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <ListenerAvatar
          avatarUrl={person.avatarUrl}
          locked={blurAvatar}
          isSupporter={person.isSupporter}
          seed={seed}
        />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="value text-lg">{person.closeness}% close</span>
            <NotTwinTag />
            {person.isSupporter && <SupporterBadge />}
          </div>
          <span className="text-sm text-white/80">
            <span className={person.ageOk ? "text-lime" : undefined}>Age {person.age}</span> ·{" "}
            <span className={person.signOk ? "text-lime" : undefined}>{signLabel(person.sign)}</span> ·{" "}
            {person.distance}
          </span>
          {person.youFit !== undefined && (
            <span className="text-xs text-white/60">You fit their card {person.youFit}%</span>
          )}
        </div>
      </div>
      <PickButton personId={person.id} picked={person.picked} label={label} />
    </li>
  );
}

function BackLink() {
  return (
    <Link href="/status" className="pill pill-ghost self-center text-sm">
      Back to my twin search
    </Link>
  );
}
