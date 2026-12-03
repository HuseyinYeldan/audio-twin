import "server-only";
import { randomInt } from "node:crypto";
import {
  buildClosestMessage,
  CLOSEST_AGE_RANGE,
  CLOSEST_MIN_AGE,
  cardMusic,
  closeness,
  distanceLabel,
  isClosestCandidate,
  isMusicOverlapCandidate,
  musicInCommon,
  musicOverlap,
  PLUS_CLOSEST_LIST_SIZE,
  PLUS_MAX_OPEN_PICKS,
  type CardMusic,
} from "@/lib/closest";
import { APP_NAME, PLUS_PLAN_NAME, PLUS_PRICE_USD } from "@/lib/constants";
import { generateMatchCode } from "@/lib/matching";
import type { ClosestMatch, Sign, Submission, TasteRarity, TwinCard } from "@/lib/types";
import { getRepo } from "./repo";
import { createBlurredAvatarUrl } from "./avatar";
import { contactViews, type ContactView, type Result } from "./service";

// "Closest listeners": when your exact audio twin hasn't signed up yet,
// discover opted-in adult listeners whose details come closest to your card OR
// who overlap with your Wrapped music taste. Clearly tagged "Not Twin".
//
// Monetization + two-sided fairness:
// * Opting in is free so the candidate pool stays large.
// * Free users see real match counts and redacted/blurred previews.
// * Unlocking TwinFinder Plus ($2.99 one-time) unblurs up to 50 closest
//   listeners + 50 music-taste overlap listeners, allows 25 active requests,
//   unlocks Taste Rarity Analytics, 9:16 HD share cards, and a Supporter badge.
// * Free Match-Back: when a Plus user picks a free user, the recipient can see
//   them under "Picked you" and match back for free so Plus buyers get real
//   replies and mutual matches. Existing active matches always stay unlocked.

/** The status page's way in. */
export interface ClosestSummary {
  /** Adults only. */
  allowed: boolean;
  on: boolean;
  isPlus: boolean;
  /** People I'm matched with, and people who picked me and wait for an answer. */
  matched: number;
  pickedMe: number;
}

/** Someone in my unlocked list, described only by how they fit my card. */
export interface ClosestPerson {
  /** Their submission id, which the pick buttons send. */
  id: string;
  age: number;
  sign: Sign;
  /** "within 25 km of Adelaide": a band, never their city. */
  distance: string;
  /** 0-100, how close they come to my card. */
  closeness: number;
  /**
   * 0-100, how close I come to their card: why they'd pick me. Only for people
   * who picked me and matches; picking can start from either side, so the two
   * can be far apart.
   */
  youFit?: number;
  ageOk: boolean;
  signOk: boolean;
  /** I asked to match with them. */
  picked: boolean;
  /** Whether this listener has unlocked TwinFinder Plus. */
  isSupporter: boolean;
  /** Google profile picture URL (https only, null if hidden or unavailable). */
  avatarUrl: string | null;
  /** Server-blurred same-origin preview URL used when the viewer hasn't unlocked Plus. */
  blurredAvatarUrl?: string | null;
  /** Populated only on Music-Taste Overlap rows (only tags already on the viewer's own card). */
  musicScore?: number;
  musicTags?: string[];
}

/** Server-redacted teaser row for free users (never leaks id, raw avatarUrl, age, sign, or location). */
export interface LockedClosestPreview {
  closeness: number;
  musicScore?: number;
  sharedMusicCount: number;
  isSupporter: boolean;
  hasAvatar: boolean;
  /** Server-blurred same-origin preview URL (`/api/avatar/blur?t=...`) when the listener has a visible Google photo. */
  blurredAvatarUrl: string | null;
}

export interface ClosestMatchView {
  id: string;
  code: string;
  person: ClosestPerson;
  contacts: ContactView[];
  note: string | null;
  firstMessage: string;
  /** The music on their card, so there's something to talk about. */
  music: CardMusic | null;
  /** Artists (and the genre) both cards mention. */
  inCommon: string[];
}

export type ClosestView =
  | { state: "none" }
  | { state: "not_allowed" }
  | { state: "off"; myCard: TwinCard; isPlus: boolean }
  | {
      state: "on";
      isPlus: boolean;
      hideAvatar: boolean;
      myCard: TwinCard;
      mySelf: { age: number; sign: Sign };
      matches: ClosestMatchView[];
      /** People who asked to match with me; I haven't answered. Free users can match back! */
      pickedMe: ClosestPerson[];
      /** Unlocked for Plus: closest people to my card, then anyone else I've asked. Empty when free. */
      people: ClosestPerson[];
      /** Unlocked for Plus: listeners sharing artists, top genre, or song. Empty when free. */
      musicMatches: ClosestPerson[];
      /** Redacted teaser cards shown behind blur for free users. */
      lockedClosest: LockedClosestPreview[];
      lockedMusic: LockedClosestPreview[];
      totalClosestCount: number;
      totalMusicOverlapCount: number;
      openPicks: number;
      maxPicks: number;
      rarity: TasteRarity;
    };

const isAdult = (sub: Submission) => sub.self.age >= CLOSEST_MIN_AGE;
const otherSub = (match: ClosestMatch, mine: string) => (match.subA === mine ? match.subB : match.subA);
const visibleAvatar = (person: Submission): string | null => {
  if (person.hideAvatar) return null;
  const url = person.avatarUrl?.trim();
  return url && url.startsWith("https://") ? url : null;
};

function describe(
  person: Submission,
  card: TwinCard,
  picked: boolean,
  options: { me?: Submission; includeMusicOverlap?: boolean } = {},
): ClosestPerson {
  const fit = closeness(person.self, card);
  const overlap = options.includeMusicOverlap ? musicOverlap(card, person.twin) : null;
  return {
    ...(options.me && { youFit: closeness(options.me.self, person.twin).score }),
    id: person.id,
    age: person.self.age,
    sign: person.self.sign,
    distance: distanceLabel(fit.distanceKm, card.city.name),
    closeness: fit.score,
    ageOk: fit.ageOk,
    signOk: fit.signOk,
    picked,
    isSupporter: Boolean(person.plusUnlockedAt),
    avatarUrl: visibleAvatar(person),
    ...(overlap && { musicScore: overlap.score, musicTags: overlap.tags }),
  };
}

export async function getClosestSummary(mine: Submission): Promise<ClosestSummary> {
  const allowed = isAdult(mine);
  const repo = getRepo();
  const isPlus = Boolean(mine.plusUnlockedAt) || (await repo.hasPlus(mine.userId));
  if (!allowed || !mine.closestOptIn) return { allowed, on: false, isPlus, matched: 0, pickedMe: 0 };
  const [picks, matches] = await Promise.all([repo.listClosestPicks(mine.id), repo.listClosestMatches(mine.id)]);
  const paired = new Set(matches.map((m) => otherSub(m, mine.id)));
  return {
    allowed,
    on: true,
    isPlus,
    matched: matches.filter((m) => m.status === "active").length,
    pickedMe: picks.incoming.filter((id) => !paired.has(id) && !picks.outgoing.includes(id)).length,
  };
}

export async function getClosestView(userId: string): Promise<ClosestView> {
  const repo = getRepo();
  const [mine, isPlus] = await Promise.all([repo.getSubmissionByUser(userId), repo.hasPlus(userId)]);
  if (!mine) return { state: "none" };
  if (!isAdult(mine)) return { state: "not_allowed" };
  if (!mine.closestOptIn) return { state: "off", myCard: mine.twin, isPlus };

  const card = mine.twin;
  let [picks, matches] = await Promise.all([repo.listClosestPicks(mine.id), repo.listClosestMatches(mine.id)]);
  // Two picks that crossed without seeing each other: connect them now.
  const crossed = picks.outgoing.filter((id) => picks.incoming.includes(id));
  if (crossed.length > 0) {
    for (const sub of await repo.getSubmissions(crossed)) await connect(mine, sub);
    [picks, matches] = await Promise.all([repo.listClosestPicks(mine.id), repo.listClosestMatches(mine.id)]);
  }

  // Anyone I've matched with before, in any state, is never listed again.
  const paired = new Set(matches.map((m) => otherSub(m, mine.id)));
  const outgoing = new Set(picks.outgoing.filter((id) => !paired.has(id)));
  const incoming = picks.incoming.filter((id) => !paired.has(id) && !outgoing.has(id));

  const [candidates, musicRaw, rarity] = await Promise.all([
    repo.findClosestCandidates(mine, Math.max(CLOSEST_MIN_AGE, card.age - CLOSEST_AGE_RANGE), card.age + CLOSEST_AGE_RANGE),
    repo.findMusicOverlapCandidates(mine, 200),
    repo.getTasteRarity(mine),
  ]);

  const closestSubs = candidates
    .filter((c) => !paired.has(c.id) && !incoming.includes(c.id) && isClosestCandidate(c.self, card))
    .map((c) => ({ sub: c, person: describe(c, card, outgoing.has(c.id)) }))
    .sort((a, b) => b.person.closeness - a.person.closeness || Number(b.person.isSupporter) - Number(a.person.isSupporter))
    .slice(0, PLUS_CLOSEST_LIST_SIZE);

  const musicSubs = musicRaw
    .filter((c) => !paired.has(c.id) && !incoming.includes(c.id) && isMusicOverlapCandidate(c.self, card, c.twin))
    .map((c) => ({ sub: c, person: describe(c, card, outgoing.has(c.id), { includeMusicOverlap: true }) }))
    .sort(
      (a, b) =>
        (b.person.musicScore ?? 0) - (a.person.musicScore ?? 0) ||
        b.person.closeness - a.person.closeness ||
        Number(b.person.isSupporter) - Number(a.person.isSupporter),
    )
    .slice(0, PLUS_CLOSEST_LIST_SIZE);

  const listed = new Set([...closestSubs.map((x) => x.person.id), ...musicSubs.map((x) => x.person.id)]);
  const active = matches.filter((m) => m.status === "active");
  const others = await repo.getSubmissions([
    ...new Set([
      ...incoming,
      ...[...outgoing].filter((id) => !listed.has(id)),
      ...active.map((m) => otherSub(m, mine.id)),
    ]),
  ]);
  const byId = new Map(others.map((s) => [s.id, s]));
  // Someone who turned it off since is gone from lists (their picks were dropped too).
  const listable = (id: string) => {
    const sub = byId.get(id);
    return sub && sub.closestOptIn && isAdult(sub) ? sub : null;
  };

  const extraPicked = [...outgoing]
    .filter((id) => !listed.has(id))
    .flatMap((id) => {
      const sub = listable(id);
      return sub ? [describe(sub, card, true)] : [];
    });

  const pickedMe = incoming
    .flatMap((id) => {
      const sub = listable(id);
      if (!sub) return [];
      const person = describe(sub, card, false, { me: mine });
      // Never leak the real avatar URL in HTML before the viewer has unlocked Plus;
      // pass an opaque server-blurred proxy URL instead.
      return [
        isPlus
          ? person
          : { ...person, avatarUrl: null, blurredAvatarUrl: createBlurredAvatarUrl(person.avatarUrl) },
      ];
    })
    .sort((a, b) => b.closeness - a.closeness)
    .slice(0, 20);

  const matchViews = await Promise.all(
    active.flatMap((m) => {
      const sub = byId.get(otherSub(m, mine.id));
      if (!sub) return [];
      const inCommon = musicInCommon(card, sub.twin);
      return [
        (async (): Promise<ClosestMatchView> => ({
          id: m.id,
          code: m.code,
          person: describe(sub, card, true, { me: mine }),
          contacts: await contactViews(sub.userId),
          note: sub.contactNote,
          firstMessage: buildClosestMessage(m.code, APP_NAME, inCommon),
          music: cardMusic(sub.twin, sub.self.listenTime),
          inCommon,
        }))(),
      ];
    }),
  );

  const lockedClosest: LockedClosestPreview[] = isPlus
    ? []
    : closestSubs.slice(0, 6).map(({ sub, person }) => ({
        closeness: person.closeness,
        sharedMusicCount: musicOverlap(card, sub.twin).tags.length,
        isSupporter: person.isSupporter,
        hasAvatar: Boolean(person.avatarUrl),
        blurredAvatarUrl: createBlurredAvatarUrl(person.avatarUrl),
      }));

  const lockedMusic: LockedClosestPreview[] = isPlus
    ? []
    : musicSubs.slice(0, 6).map(({ person }) => ({
        closeness: person.closeness,
        musicScore: person.musicScore,
        sharedMusicCount: person.musicTags?.length ?? 1,
        isSupporter: person.isSupporter,
        hasAvatar: Boolean(person.avatarUrl),
        blurredAvatarUrl: createBlurredAvatarUrl(person.avatarUrl),
      }));

  return {
    state: "on",
    isPlus,
    hideAvatar: Boolean(mine.hideAvatar),
    myCard: card,
    mySelf: { age: mine.self.age, sign: mine.self.sign },
    matches: matchViews,
    pickedMe,
    people: isPlus ? [...closestSubs.map((x) => x.person), ...extraPicked] : [],
    musicMatches: isPlus ? musicSubs.map((x) => x.person) : [],
    lockedClosest,
    lockedMusic,
    totalClosestCount: closestSubs.length,
    totalMusicOverlapCount: musicSubs.length,
    openPicks: outgoing.size,
    maxPicks: isPlus ? PLUS_MAX_OPEN_PICKS : 0,
    rarity,
  };
}

/** Records the match between two people who picked each other and clears their picks. */
async function connect(mine: Submission, other: Submission): Promise<void> {
  const repo = getRepo();
  await repo.insertClosestMatch({
    subA: mine.id,
    subB: other.id,
    userA: mine.userId,
    userB: other.userId,
    code: generateMatchCode(() => randomInt(0, 1_000_000) / 1_000_000, "CLOSE"),
  });
  await repo.deleteClosestPick(mine.id, other.id);
  await repo.deleteClosestPick(other.id, mine.id);
}

export async function setClosestOptIn(userId: string, on: boolean): Promise<Result> {
  const repo = getRepo();
  const mine = await repo.getSubmissionByUser(userId);
  if (!mine) return { ok: false, error: "Submit your twin card first." };
  if (on && !isAdult(mine)) return { ok: false, error: `Closest listeners are for people ${CLOSEST_MIN_AGE} and over.` };
  await repo.setClosestOptIn(mine.id, on);
  // Turning it off takes you out of everyone's lists, including requests you sent or got.
  if (!on) await repo.deleteClosestPicksFor(mine.id);
  return { ok: true };
}

export async function setHideAvatar(userId: string, hide: boolean): Promise<Result> {
  const repo = getRepo();
  const mine = await repo.getSubmissionByUser(userId);
  if (!mine) return { ok: false, error: "Submit your twin card first." };
  await repo.setHideAvatar(mine.id, hide);
  return { ok: true };
}

/** "Match" on someone in my list. If they already picked me, anyone can match back for free. */
export async function pickClosest(userId: string, targetId: string): Promise<Result & { matched?: boolean }> {
  const repo = getRepo();
  const [mine, isPlus] = await Promise.all([repo.getSubmissionByUser(userId), repo.hasPlus(userId)]);
  if (!mine?.closestOptIn || !isAdult(mine)) return { ok: false, error: "Turn on closest listeners first." };
  const target = await repo.getSubmission(targetId);
  const gone = { ok: false as const, error: "This person isn't available any more." };
  if (!target || target.id === mine.id || !target.closestOptIn || !isAdult(target)) return gone;

  const [picks, matches] = await Promise.all([repo.listClosestPicks(mine.id), repo.listClosestMatches(mine.id)]);
  const paired = new Set(matches.map((m) => otherSub(m, mine.id)));
  if (paired.has(target.id)) return gone;
  const theyPickedMe = picks.incoming.includes(target.id);
  if (!theyPickedMe) {
    if (!isPlus) {
      return { ok: false, error: `Unlock ${PLUS_PLAN_NAME} (${PLUS_PRICE_USD} one-time) to send match requests.` };
    }
    const eligible =
      target.status === "searching" &&
      (isClosestCandidate(target.self, mine.twin) || isMusicOverlapCandidate(target.self, mine.twin, target.twin));
    if (!eligible) return gone;
    const open = picks.outgoing.filter((id) => id !== target.id && !paired.has(id)).length;
    if (open >= PLUS_MAX_OPEN_PICKS) {
      return {
        ok: false,
        error: `You can have ${PLUS_MAX_OPEN_PICKS} requests open at once. Undo one to pick someone else.`,
      };
    }
  }

  await repo.insertClosestPick(mine.id, target.id);
  // Look again after writing: they may have picked me a moment ago.
  const after = theyPickedMe || (await repo.listClosestPicks(mine.id)).incoming.includes(target.id);
  if (!after) return { ok: true, matched: false };
  await connect(mine, target);
  return { ok: true, matched: true };
}

export async function unpickClosest(userId: string, targetId: string): Promise<Result> {
  const repo = getRepo();
  const mine = await repo.getSubmissionByUser(userId);
  if (!mine) return { ok: false, error: "Submit your twin card first." };
  await repo.deleteClosestPick(mine.id, targetId);
  return { ok: true };
}

async function loadOwnClosestMatch(userId: string, id: string): Promise<ClosestMatch | null> {
  const match = await getRepo().getClosestMatch(id);
  return match && (match.userA === userId || match.userB === userId) ? match : null;
}

/** Unmatch. The other side is never told; the pair is never listed to each other again. */
export async function endClosestMatch(userId: string, id: string): Promise<Result> {
  const match = await loadOwnClosestMatch(userId, id);
  if (!match || match.status !== "active") return { ok: false, error: "This match is no longer available." };
  await getRepo().setClosestMatchStatus(match.id, "ended");
  return { ok: true };
}

export async function reportClosestMatch(userId: string, id: string, reason: string): Promise<Result> {
  const match = await loadOwnClosestMatch(userId, id);
  if (!match) return { ok: false, error: "This match is no longer available." };
  const repo = getRepo();
  await repo.insertClosestReport(match.id, userId, reason.slice(0, 500));
  if (match.status === "active") await repo.setClosestMatchStatus(match.id, "reported");
  return { ok: true };
}
