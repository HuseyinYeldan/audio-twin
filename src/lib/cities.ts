// Server-side city lookup backed by GeoNames cities500 (CC BY 4.0): every place
// with 500+ people and its names in other languages, built into
// src/data/cities.tsv.gz by scripts/build-cities.mjs. Runs offline: no
// geocoding API, no cost.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { countryCodeFromName, countryCodesFor, countryName } from "./country";
import { editDistance, normalizeText } from "./text";
import type { City } from "./types";
import { usStateCode, usStateFromName } from "./usStates";

export { countryName };

interface IndexedCity {
  id: number;
  name: string;
  /**
   * Normalised names to match: the full name, each part of a bilingual one, and
   * its names in other languages ("wien", "viena" for Vienna).
   */
  variants: string[];
  /** variants[0..ownNames) are the city's own names; the rest are other languages'. */
  ownNames: number;
  country: string;
  region: string | undefined;
  population: number;
  lat: number;
  lng: number;
}

/** GeoNames region codes are letters in some countries (US "OH", GB "ENG") and numbers in most. Only letters mean anything to people. */
function readableRegion(code: string): string | undefined {
  return /^[A-Z]{2,3}$/.test(code) ? code : undefined;
}

/**
 * GeoNames writes bilingual cities as "Gasteiz / Vitoria" or "Biel/Bienne", and
 * some with a qualifier, "Frankfurt (Oder)". People type either part, or both
 * the other way round ("Vitoria-Gasteiz"), so each is a name of its own.
 */
export function nameVariants(name: string, altName?: string): string[] {
  const variants = new Set<string>();
  const add = (value: string) => {
    const norm = normalizeText(value);
    if (norm) variants.add(norm);
  };
  add(name);
  if (altName) add(altName);
  const bare = name.replace(/\s*\([^)]*\)/g, "");
  add(bare);
  const parts = bare.split("/").map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    parts.forEach(add);
    add([...parts].reverse().join(" "));
  }
  // Wrapped and people say "Marikina City" or "Pasig" for what GeoNames calls
  // "Marikina" or "Pasig City", so the bare name counts too.
  for (const variant of [...variants]) {
    const plain = withoutCityWord(variant);
    if (plain) variants.add(plain);
  }
  return [...variants];
}

/** "marikina city" or "city of marikina" → "marikina"; null when there's no such word. */
export function withoutCityWord(name: string): string | null {
  const plain = name.replace(/^city of /, "").replace(/ city$/, "");
  return plain !== name && plain.length >= 2 ? plain : null;
}

let index: IndexedCity[] | null = null;
let byId: Map<number, IndexedCity> | null = null;

/**
 * One line per place, biggest first (see scripts/build-cities.mjs):
 * id, name, ascii name, country, region, population, lat, lng, other names.
 * Read from disk rather than bundled; next.config.ts ships the file with the server.
 */
function load(): IndexedCity[] {
  if (index) return index;
  const text = gunzipSync(readFileSync(join(process.cwd(), "src/data/cities.tsv.gz"))).toString("utf8");
  index = text.split("\n").map((line) => {
    const [id, name, ascii, country, region, population, lat, lng, aliases] = line.split("\t");
    const own = nameVariants(name, ascii || undefined);
    const others = aliases ? aliases.split("|").filter((a) => !own.includes(a)) : [];
    return {
      id: Number(id),
      name,
      variants: [...own, ...others],
      ownNames: own.length,
      country,
      region: readableRegion(region),
      population: Number(population),
      lat: Number(lat),
      lng: Number(lng),
    };
  });
  byId = new Map(index.map((c) => [c.id, c]));
  return index;
}

function toCity(c: IndexedCity): City {
  return {
    id: c.id,
    name: c.name,
    country: c.country,
    countryName: countryName(c.country),
    ...(c.region ? { region: c.region } : {}),
    lat: c.lat,
    lng: c.lng,
  };
}

export function getCityById(id: number): City | null {
  load();
  const city = byId!.get(id);
  return city ? toCity(city) : null;
}

// "word": a whole-word start ("new york" in "new york city"). A city's own names
// rank above its names in other languages for partial matches, so "Ber" offers
// Berlin before Véroia ("Berrhoia"). "inner": a later word of the name
// ("marikina" in "lungsod ng marikina"), the last resort.
type Tier = "exact" | "aliasExact" | "word" | "prefix" | "aliasWord" | "aliasPrefix" | "inner";
const TIER_ORDER: Tier[] = ["exact", "aliasExact", "word", "prefix", "aliasWord", "aliasPrefix", "inner"];

/**
 * Autocomplete with no country: how much a fit counts, times population. An
 * exact name wins over a same-sized city that merely starts that way, but a
 * village called "Lo" doesn't beat London when someone types "Lo". Partial
 * fits of other-language names come after, by size: Beirut's many spellings
 * mustn't push Berlin down for "Ber".
 */
const TIER_WEIGHT: Partial<Record<Tier, number>> = { exact: 20, aliasExact: 10, word: 1, prefix: 1 };

/** How `name` fits a city: the same name, or the start of one of its names. */
function tierOf(city: IndexedCity, name: string): Tier | null {
  let best: Tier | null = null;
  const rank = (tier: Tier) => TIER_ORDER.indexOf(tier);
  city.variants.forEach((variant, i) => {
    if (best === "exact") return;
    const own = i < city.ownNames;
    const tier: Tier | null = variant === name
      ? own ? "exact" : "aliasExact"
      : variant.startsWith(`${name} `)
      ? own ? "word" : "aliasWord"
      : variant.startsWith(name)
        ? own ? "prefix" : "aliasPrefix"
        : variant.includes(` ${name}`)
          ? "inner"
          : null;
    if (tier && (best === null || rank(tier) < rank(best))) best = tier;
  });
  return best;
}

/** Where a search looks: true for the places it may offer. */
type Area = (city: IndexedCity) => boolean;

/**
 * Places in `countries`, or in `states` of the US. When states are named, the
 * rest of the US is left out: "Dover, DE, US" is Dover, Delaware. Both at once
 * cover "DE" (Delaware or Germany) and "Georgia" (the state or the country).
 */
function areaOf(countries: string[], states: string[] = []): Area | null {
  if (countries.length === 0 && states.length === 0) return null;
  return (city) =>
    city.country === "US" && states.length > 0 ? states.includes(city.region ?? "") : countries.includes(city.country);
}

/**
 * Cities called `name`, biggest first, optionally only in `area`. Ranks
 * exact names, then whole-word starts and close spellings, then the rest.
 */
function search(name: string, area: Area | null, limit: number, exactOnly = false): IndexedCity[] {
  const cities = load();
  const tiers: Record<Tier, IndexedCity[]> = {
    exact: [], aliasExact: [], word: [], prefix: [], aliasWord: [], aliasPrefix: [], inner: [],
  };
  const fits: Array<{ city: IndexedCity; tier: Tier }> = [];
  // Biggest first, so stopping at `limit` exact names keeps the biggest ones.
  for (const city of cities) {
    if (area && !area(city)) continue;
    const tier = tierOf(city, name);
    if (!tier) continue;
    tiers[tier].push(city);
    fits.push({ city, tier });
    if (tiers.exact.length + tiers.aliasExact.length >= limit) break;
  }
  const bySize = (a: IndexedCity, b: IndexedCity) => b.population - a.population;
  const exact = [...tiers.exact, ...tiers.aliasExact].sort(bySize);
  if (exactOnly) return exact.slice(0, limit);

  if (!area) {
    if (fits.length > 0) {
      const score = (f: { city: IndexedCity; tier: Tier }) => f.city.population * (TIER_WEIGHT[f.tier] ?? 0);
      const lead = fits.filter((f) => TIER_WEIGHT[f.tier]).sort((a, b) => score(b) - score(a));
      return [...lead.map((f) => f.city), ...[...tiers.aliasWord, ...tiers.aliasPrefix].sort(bySize), ...tiers.inner].slice(0, limit);
    }
    // Nothing starts like that anywhere: most likely a typo ("Marikna").
    return closeSpellings(cities, name, null).slice(0, limit).map((c) => c.city);
  }
  // Whole-word starts only lead when resolving card text (below); typing "Lo"
  // should offer London before Lo Prado, so here they merge by size.
  const partial = [
    ...[...tiers.word, ...tiers.prefix].sort(bySize),
    ...[...tiers.aliasWord, ...tiers.aliasPrefix].sort(bySize),
    ...tiers.inner,
  ];
  if (exact.length > 0) return [...exact, ...partial].slice(0, limit);

  // No exact name in that country: Wrapped may use a translated name ("Lucerna"
  // or "Lucerne" for Luzern, "Milano" for Milan), or OCR misread a letter. A
  // one-letter slip ranks with whole-word starts, by size, so "Milano" finds
  // Milan before "Milano Marittima" and "New York" finds New York City, not New Dorp.
  const close = closeSpellings(cities, name, area);
  const near = [...close.filter((c) => c.distance <= 1).map((c) => c.city), ...tiers.word, ...tiers.aliasWord].sort(
    (a, b) => b.population - a.population,
  );
  const ranked = [
    ...near,
    ...close.filter((c) => c.distance > 1).map((c) => c.city),
    ...tiers.prefix,
    ...tiers.aliasPrefix,
    ...tiers.inner,
  ];
  return [...new Map(ranked.map((c) => [c.id, c])).values()].slice(0, limit);
}

/**
 * Cities within a small edit distance of `name`, closest then biggest first.
 * Anywhere (`countries` null) only allows one slip, and only in longer names:
 * the whole world has a lot of near-namesakes.
 */
function closeSpellings(cities: IndexedCity[], name: string, area: Area | null) {
  const max = area ? (name.length >= 7 ? 2 : name.length >= 4 ? 1 : 0) : name.length >= 5 ? 1 : 0;
  if (max === 0) return [];
  const close: Array<{ city: IndexedCity; distance: number }> = [];
  for (const city of cities) {
    if (area && !area(city)) continue;
    const distance = Math.min(...city.variants.map((v) => editDistance(name, v, max)));
    if (distance <= max) close.push({ city, distance });
  }
  return close.sort((a, b) => a.distance - b.distance || b.city.population - a.city.population);
}

/**
 * What follows the city's name: "Belgium", "DE", "Delaware" or "Delaware,
 * United States". The country is the last part; any part may be a US state.
 */
function areaFor(rest: string[]): Area | null {
  const parts = rest.map((part) => part.trim()).filter((part) => normalizeText(part));
  if (parts.length === 0) return null;
  const states = [...new Set(parts.map(usStateCode).filter((code): code is string => code !== null))];
  const { codes, sure } = countryCodesFor(parts[parts.length - 1]);
  // "Delaware" must not count as a guess at some country's name.
  return areaOf(sure || states.length === 0 ? codes : [], states);
}

/**
 * Autocomplete. Accepts "Bru", "Brussels", "Brussels, Belgium" or "Dover, DE",
 * with the country in any language. Exact name matches first, then prefix
 * matches, each by population. A US state on its own ("Delaware") also offers
 * its biggest places.
 */
export function searchCities(query: string, limit = 8): City[] {
  const [rawName, ...rest] = query.split(",");
  const name = normalizeText(rawName ?? "");
  if (name.length < 2) return [];
  const area = areaFor(rest);
  const found = search(name, area, limit);
  const seen = new Set(found.map((c) => c.id));
  const add = (cities: IndexedCity[]) => {
    for (const city of cities) {
      if (seen.has(city.id)) continue;
      seen.add(city.id);
      found.push(city);
    }
  };
  // Typed "Marikina City" for a place GeoNames calls plain "Marikina".
  const plain = withoutCityWord(name);
  if (plain && found.length < limit) add(search(plain, area, limit));
  // Typed the state, not a town in it ("Delaware", "Delaware, US"). Not for
  // "Georgia", which is a country too.
  const inUs = rest.length === 0 || countryCodeFromName(rest[rest.length - 1]) === "US";
  const state = inUs && !countryCodeFromName(name) ? usStateFromName(name) : null;
  if (state) {
    // Up to two places named after the state (Delaware, Ohio) first, then the state's biggest.
    for (const city of found.splice(2)) seen.delete(city.id);
    add(load().filter((c) => c.country === "US" && c.region === state).slice(0, limit));
  }
  return found.slice(0, limit).map(toCity);
}

/**
 * Best guess for a Wrapped location string like "Brussels, Belgium". Stricter
 * than autocomplete: when the country can't be read, only an exact city name
 * counts, so it never silently picks a same-named town elsewhere.
 *
 * OCR splits long names at line breaks ("Kuwait, City, Kuwait",
 * "San Pedro, Sula, Honduras") and cuts the country short ("Auckland, New"),
 * so it tries the readings in order of how likely they are.
 */
export function resolveCity(locationText: string): City | null {
  const parts = locationText
    .split(",")
    .map((part) => normalizeText(part))
    .filter(Boolean);
  if (parts.length === 0 || parts.join(" ").length < 2) return null;
  if (parts.length === 1) {
    const [best] = search(parts[0], null, 1);
    return best ? toCity(best) : null;
  }

  const { codes, sure } = countryCodesFor(parts[parts.length - 1]);
  const area = areaOf(codes);
  if (area) {
    const before = parts.slice(0, -1);
    const names = [before.join(" "), before[0], before.slice(1).join(" ")].flatMap((n) =>
      // "Ormoc City" is "Ormoc" in GeoNames.
      n.endsWith(" city") ? [n, n.slice(0, -5)] : [n],
    );
    const tries = [...new Set(names)].filter((n) => n.length >= 2);
    for (const name of tries) {
      const [best] = search(name, area, 1, true);
      if (best) return toCity(best);
    }
    // A guessed country plus a loose spelling is too much guessing ("Cayenne, Frans"
    // must not become Mayenne, France), so only a country we're sure of allows it.
    if (sure) {
      for (const name of tries) {
        const [best] = search(name, area, 1);
        if (best) return toCity(best);
      }
    }
  }
  // No country we can read: the comma may sit inside the name ("Santiago de los, Caballeros").
  const [whole] = search(parts.join(" "), null, 1, true);
  return whole ? toCity(whole) : null;
}
