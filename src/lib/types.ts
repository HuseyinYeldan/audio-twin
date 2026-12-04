export const SIGNS = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
] as const;
export type Sign = (typeof SIGNS)[number];

/** Wrapped's "Usually listens" values, in time-of-day order (neighbours get partial credit). */
export const LISTEN_TIMES = [
  "early_morning",
  "morning",
  "afternoon",
  "early_evening",
  "evening",
  "night",
  "late_night",
] as const;
export type ListenTime = (typeof LISTEN_TIMES)[number];

export interface City {
  id: number;
  name: string;
  /** ISO 3166-1 alpha-2 */
  country: string;
  countryName: string;
  /** State/region code when it's readable ("OH", "ENG", "LU"), to tell same-named towns apart. */
  region?: string;
  lat: number;
  lng: number;
  /** In search results only: a bigger town nearby, when another result has the same name and region. */
  near?: string;
}

/** What a user tells us about themselves. */
export interface SelfDetails {
  age: number;
  sign: Sign;
  city: City;
  joinYear: number | null;
  joinMonth: number | null;
  listenTime: ListenTime | null;
}

/** What Spotify told a user about their twin. */
export interface TwinCard {
  city: City;
  age: number;
  sign: Sign;
  listenTime: ListenTime | null;
  joinYear: number | null;
  joinMonth: number | null;
  artistA: string | null;
  artistB: string | null;
  genre: string | null;
  listeningAgeDecade: number | null;
  /** "17 of your top artists are the same". */
  sharedArtistCount: number | null;
  /** "You each played <title> by <artist> more than <plays> times". */
  songTitle: string | null;
  songArtist: string | null;
  songPlays: number | null;
  /** Language the card was in (ISO 639-1). Genres are translated, so they only compare within a language. */
  lang: string;
}

export type SubmissionStatus = "searching" | "matched";

export interface Submission {
  id: string;
  userId: string;
  self: SelfDetails;
  twin: TwinCard;
  editedFields: string[];
  /** Effective auto-reveal: the user consented and didn't over-edit the card. */
  autoReveal: boolean;
  status: SubmissionStatus;
  contactNote: string | null;
  /** Turned on "Match closest user": listed for others whose card they come close to. */
  closestOptIn: boolean;
  /** How many times they changed their own details in Settings. */
  selfChanges: number;
  /** Set for accounts with a legacy Plus purchase (Supporter badge only). */
  plusUnlockedAt?: string | null;
  /** Google account profile photo URL shown on Closest listener cards (unless hidden). */
  avatarUrl?: string | null;
  /** Opt-out flag: hides the user's Google profile picture on Closest listener cards. */
  hideAvatar?: boolean;
  createdAt: string;
}

/** Live aggregate counts across all TwinFinder cards for Taste Rarity Analytics. */
export interface TasteRarity {
  totalCards: number;
  artistACount: number;
  artistBCount: number;
  artistBridgeCount: number;
  genreCount: number;
  songCount: number;
  listeningAgeCount: number;
  lookingForMeCount: number;
}

export type MatchKind = "mutual" | "one_way";
export type MatchStatus = "pending" | "revealed" | "declined" | "expired" | "reported";

export interface Match {
  id: string;
  subA: string;
  subB: string;
  userA: string;
  userB: string;
  score: number;
  kind: MatchKind;
  code: string;
  status: MatchStatus;
  aAccepted: boolean;
  bAccepted: boolean;
  createdAt: string;
  expiresAt: string;
}

/** A "Not Twin" match: two people who picked each other from their closest-users lists. */
export type ClosestMatchStatus = "active" | "ended" | "reported";

export interface ClosestMatch {
  id: string;
  subA: string;
  subB: string;
  userA: string;
  userB: string;
  code: string;
  status: ClosestMatchStatus;
  createdAt: string;
}

/** What an admin did about a report: nothing needed, or removed the reported person. */
export type ReportResolution = "dismissed" | "removed";

/** Someone reporting a twin match (matchId) or a "Not Twin" match (closestMatchId). */
export interface Report {
  id: string;
  matchId: string | null;
  closestMatchId: string | null;
  reporterId: string;
  reason: string;
  createdAt: string;
  resolvedAt: string | null;
  resolution: ReportResolution | null;
}
