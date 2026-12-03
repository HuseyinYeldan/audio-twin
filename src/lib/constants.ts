/** Working product name. Must never contain "Spotify" (see PLAN.md §9). */
export const APP_NAME = "TwinFinder";

/** The live address, for links search engines and social apps see (canonical URLs, sitemap, share cards). */
export const SITE_URL = "https://audio-twins.app";

/** Shown in search results and share cards. Describing the feature by name is fine; the app's own name stays Spotify-free. */
export const SITE_DESCRIPTION =
  "Find your Spotify audio twin. Upload the audio twin card from your Wrapped and we match you with your twin when they sign up too. Free, private, takes a minute.";

export const WRAPPED_YEAR = 2026;

/**
 * The age shown on a Wrapped twin card is taken at Wrapped time, so a user's
 * own age is computed at this same date to compare like with like.
 */
export const WRAPPED_REFERENCE_DATE = new Date(Date.UTC(2026, 11, 1));

/** Spotify launched in 2006; nobody can have joined earlier. */
export const FIRST_JOIN_YEAR = 2006;

export const STRONG_MATCH_SCORE = 80;
export const POSSIBLE_MATCH_SCORE = 60;
/** Two top candidates closer than this are ambiguous: wait for more data. */
export const AMBIGUITY_MARGIN = 5;
/** Editing more twin-card fields than this after OCR turns auto-reveal off. */
export const MAX_EDITS_FOR_AUTO_REVEAL = 3;
export const MATCH_EXPIRY_DAYS = 14;
/** How often someone may change their own details in Settings, so nobody fishes with fake birthdays. */
export const MAX_SELF_CHANGES = 3;

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Google AdSense publisher ID: the site-ownership tag, the ad script and /ads.txt. */
export const ADSENSE_CLIENT = "ca-pub-5450084882611529";

/** The app's public inbox for feedback and sponsors: a dedicated address, not anyone's personal one. */
export const CONTACT_EMAIL = "audiotwinsapp@gmail.com";

/** Organization / operator name. */
export const OPERATOR_NAME = "Audio Twins";

/** Legacy label retained for existing supporter purchase records. */
export const PLUS_PLAN_NAME = `${APP_NAME} Plus`;

/** A mailto: link with the subject filled in, so messages are easy to sort. */
export function contactMailto(subject: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

/** Voluntary tips (Buy Me a Coffee). Tips don't unlock anything. */
export const SUPPORT_URL = "https://buymeacoffee.com/audiotwins";
