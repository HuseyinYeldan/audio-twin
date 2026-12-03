// "Closest users": when your twin hasn't signed up, people whose own details
// come nearest to your Wrapped card. They are not your twin, so every screen
// tags them "Not Twin". Pure functions; the service decides who may see whom.
import { distanceKm } from "./geo";
import { normalizeText } from "./text";
import type { ListenTime, SelfDetails, TwinCard } from "./types";

/** Picking strangers is for adults only, on both sides. */
export const CLOSEST_MIN_AGE = 18;
/** How far from the card's age someone may be and still be listed. */
export const CLOSEST_AGE_RANGE = 3;
/** How many people the list shows. */
export const CLOSEST_LIST_SIZE = 10;
/** Below this nobody is "close": a different sign, years apart and far away. */
export const CLOSEST_MIN_SCORE = 20;
/** Requests waiting for an answer, so nobody picks everyone. */
export const MAX_OPEN_PICKS = 5;

const WEIGHTS = { location: 35, age: 30, sign: 25, joined: 10 } as const;

export interface Closeness {
  /** 0-100: how close `self` comes to the card. */
  score: number;
  distanceKm: number;
  ageOk: boolean;
  signOk: boolean;
}

function locationFit(km: number): number {
  if (km <= 25) return 1;
  if (km <= 100) return 0.8;
  if (km <= 300) return 0.6;
  if (km <= 1000) return 0.4;
  if (km <= 3000) return 0.2;
  return 0;
}

/** How close one person's own details come to a card (what Wrapped said about someone's twin). */
export function closeness(self: SelfDetails, card: TwinCard): Closeness {
  const km = distanceKm(self.city, card.city);
  const ageGap = Math.abs(self.age - card.age);
  const parts: Array<[number, number]> = [
    [WEIGHTS.location, locationFit(km)],
    [WEIGHTS.age, Math.max(0, 1 - ageGap / (CLOSEST_AGE_RANGE + 1))],
    [WEIGHTS.sign, self.sign === card.sign ? 1 : 0],
  ];
  if (self.joinYear && card.joinYear) {
    const sameMonth = self.joinMonth !== null && self.joinMonth === card.joinMonth;
    parts.push([WEIGHTS.joined, self.joinYear === card.joinYear ? (sameMonth ? 1 : 0.5) : 0]);
  }
  const total = parts.reduce((sum, [w, v]) => sum + w * v, 0);
  const weights = parts.reduce((sum, [w]) => sum + w, 0);
  return { score: Math.round((total / weights) * 100), distanceKm: km, ageOk: ageGap === 0, signOk: self.sign === card.sign };
}

/** Whether someone can be listed for this card: an adult within a few years of the card's age who comes close enough. */
export function isClosestCandidate(self: SelfDetails, card: TwinCard): boolean {
  return (
    self.age >= CLOSEST_MIN_AGE &&
    Math.abs(self.age - card.age) <= CLOSEST_AGE_RANGE &&
    closeness(self, card).score >= CLOSEST_MIN_SCORE
  );
}

/**
 * Roughly how far someone is from the card's place. Bands, never their city:
 * "within 25 km of Adelaide", "about 350 km from Adelaide".
 */
export function distanceLabel(km: number, placeName: string): string {
  if (km <= 25) return `within 25 km of ${placeName}`;
  if (km <= 100) return `within 100 km of ${placeName}`;
  if (km <= 1000) return `about ${Math.round(km / 50) * 50} km from ${placeName}`;
  return `over 1,000 km from ${placeName}`;
}

/**
 * The music on someone's Wrapped twin card. That card lists what they share
 * with their twin, so it reads as their own taste. Shown only to a closest
 * match (both picked each other), never in a list.
 */
export interface CardMusic {
  /** Wrapped's "you two hop from A to B". */
  artistPath: [string, string] | null;
  genre: string | null;
  song: { title: string; artist: string | null; plays: number | null } | null;
  /** Wrapped's listening age, e.g. 30 for "30s". */
  listeningAge: number | null;
  /** From their own details: the card's "usually listens" is about their twin. */
  listenTime: ListenTime | null;
}

export function cardMusic(card: TwinCard, listenTime: ListenTime | null): CardMusic | null {
  const music: CardMusic = {
    artistPath: card.artistA && card.artistB ? [card.artistA, card.artistB] : null,
    genre: card.genre,
    song: card.songTitle ? { title: card.songTitle, artist: card.songArtist, plays: card.songPlays } : null,
    listeningAge: card.listeningAgeDecade,
    listenTime,
  };
  return music.artistPath || music.genre || music.song || music.listeningAge ? music : null;
}

function cardArtists(card: TwinCard): string[] {
  return [card.artistA, card.artistB, card.songArtist].filter((a): a is string => Boolean(a?.trim()));
}

/**
 * Artists, and the genre, that both cards mention: something to open with.
 * Genres are translated, so they only count when both cards are in one language.
 */
export function musicInCommon(mine: TwinCard, theirs: TwinCard): string[] {
  const ours = new Set(cardArtists(mine).map(normalizeText));
  const shared = new Map<string, string>();
  for (const artist of cardArtists(theirs)) {
    const key = normalizeText(artist);
    if (key && ours.has(key) && !shared.has(key)) shared.set(key, artist);
  }
  const both = [...shared.values()];
  if (mine.genre && theirs.genre && mine.lang === theirs.lang && normalizeText(mine.genre) === normalizeText(theirs.genre)) {
    both.push(theirs.genre);
  }
  return both;
}

export function buildClosestMessage(code: string, appName: string, inCommon: string[] = []): string {
  const hook = inCommon.length > 0 ? `we both like ${inCommon[0]}` : "close";
  return `Hey! We matched as closest users on ${appName}. Not audio twins, but ${hook} 🎧 Match code ${code}.`;
}
