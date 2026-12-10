// Builds src/data/cities.tsv.gz, the city list behind the city search.
//
// Source: GeoNames cities500 (CC BY 4.0, https://www.geonames.org/), with each
// place's names in other languages ("Wien", "Londres", "Estocolmo"), because
// Wrapped prints the place in the app's language. Only places of 1,000+ people
// are kept (MIN_POPULATION below). Re-run now and then: GeoNames adds and fixes
// places all the time (an older snapshot had no Marikina, a city of 470,000).
//   1. Download https://download.geonames.org/export/dump/cities500.zip and unzip it.
//   2. node scripts/build-cities.mjs path/to/cities500.txt
//
// A country file (US.txt) can follow, for that country's smaller places, but
// with MIN_POPULATION at 1,000 it adds nothing: its extra places are under 500.
//
// One line per place, biggest first:
//   id  name  asciiName  country  region  population  lat  lng  alias|alias|…
// asciiName is empty when it's just the name without accents; aliases are
// already normalised.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const source = process.argv[2];
const countryFiles = process.argv.slice(3);
if (!source) {
  console.error("Usage: node scripts/build-cities.mjs path/to/cities500.txt [path/to/US.txt …]");
  process.exit(1);
}

// Same as normalizeText in src/lib/text.ts.
const FOLD = { ı: "i", ł: "l", ø: "o", đ: "d", ß: "ss", æ: "ae", œ: "oe" };
const normalize = (value) =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[ıłøđßæœ]/g, (c) => FOLD[c])
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Places that aren't there any more: historical, abandoned, destroyed.
const GONE = new Set(["PPLH", "PPLQ", "PPLW", "PPLCH"]);

// Latin-script names only: the OCR models we ship read Latin text. GeoNames
// also lists machine transliterations ("lai sai si ka er de"), which are all
// lowercase, so a name must start with a capital.
const LATIN = /^[\p{Script=Latin}' .-]+$/u;

const toPlace = (f) => ({
  id: Number(f[0]),
  name: f[1],
  ascii: f[2],
  alternates: f[3] ?? "",
  lat: Number(f[4]),
  lng: Number(f[5]),
  country: f[8],
  region: f[10],
  population: Number(f[14]) || 0,
});

const places = [];
const ids = new Set();
function read(file, keep) {
  let added = 0;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const f = line.split("\t");
    if (f.length < 15 || GONE.has(f[7]) || ids.has(Number(f[0])) || !keep(f)) continue;
    ids.add(Number(f[0]));
    places.push(toPlace(f));
    added += 1;
  }
  return added;
}
read(source, () => true);

// From a country file, only towns and villages: not neighbourhoods (PPLX), which
// would crowd the list with every "Bay View Estates", nor other kinds of feature.
const SMALL_PLACE = /^(PPL|PPLA\d?|PPLC|PPLL|PPLS|PPLF|PPLG)$/;
// A small place with the same name and state as one already listed, close by,
// is the same town twice: it would show up as two identical options.
const sameName = new Map();
const nameKey = (p) => `${p.country} ${p.region} ${normalize(p.name)}`;
const remember = (p) => sameName.set(nameKey(p), [...(sameName.get(nameKey(p)) ?? []), p]);
const closeBy = (a, b) => Math.abs(a.lat - b.lat) < 0.3 && Math.abs(a.lng - b.lng) < 0.4;
places.forEach(remember);
for (const file of countryFiles) {
  const added = read(file, (f) => {
    if (f[6] !== "P" || !SMALL_PLACE.test(f[7])) return false;
    const place = toPlace(f);
    if ((sameName.get(nameKey(place)) ?? []).some((other) => closeBy(place, other))) return false;
    remember(place);
    return true;
  });
  console.log(`${file}: ${added} smaller places`);
}
places.sort((a, b) => b.population - a.population || a.id - b.id);

// The whole list (380,000 places) took 200 MB of server memory and 1.6 s of CPU
// to load, more than a free host allows. Places under 1,000 people are dropped:
// 150,000 are left, and people in smaller ones pick the nearest town.
const MIN_POPULATION = 1000;
const firstSmall = places.findIndex((p) => p.population < MIN_POPULATION);
if (firstSmall !== -1) places.splice(firstSmall);

// An alias never takes over another real city's own name: GeoNames lists
// "Bienne" for Vienna, but Bienne is Biel/Bienne. Bilingual names count by part.
const taken = new Set();
for (const p of places) {
  if (p.population < 15000) continue;
  const bare = p.name.replace(/\s*\([^)]*\)/g, "");
  for (const part of [p.name, bare, ...bare.split("/")]) taken.add(normalize(part));
}

let aliasCount = 0;
const lines = places.map((p) => {
  const own = new Set([p.name, p.ascii].map(normalize));
  const names = new Set();
  for (const raw of p.alternates.split(",")) {
    const alt = raw.trim();
    if (alt.length < 4 || alt[0] !== alt[0].toUpperCase() || alt[0] === alt[0].toLowerCase()) continue;
    if (!LATIN.test(alt)) continue;
    if (alt === alt.toUpperCase() && alt.length <= 4) continue; // airport and other codes
    const name = normalize(alt);
    // Under 4 letters an alias is mostly noise ("Ber" for Véroia would beat Berlin).
    if (name.length >= 4 && name.length <= 40 && !own.has(name) && !taken.has(name)) names.add(name);
  }
  aliasCount += names.size;
  const ascii = normalize(p.ascii) === normalize(p.name) ? "" : p.ascii;
  return [p.id, p.name, ascii, p.country, p.region, p.population, p.lat.toFixed(4), p.lng.toFixed(4), [...names].sort().join("|")].join(
    "\t",
  );
});

const data = gzipSync(lines.join("\n"), { level: 9 });
writeFileSync(new URL("../src/data/cities.tsv.gz", import.meta.url), data);
console.log(`${places.length} places, ${aliasCount} other names, ${(data.length / 1e6).toFixed(1)} MB`);
