// Builds src/data/cities.tsv.gz, the city list behind the city search.
//
// Source: GeoNames cities500 (CC BY 4.0, https://www.geonames.org/): every
// place with 500+ people, with its names in other languages ("Wien",
// "Londres", "Estocolmo"), because Wrapped prints the place in the app's
// language. Re-run now and then: GeoNames adds and fixes places all the time
// (an older snapshot had no Marikina, a city of 470,000).
//   1. Download https://download.geonames.org/export/dump/cities500.zip and unzip it.
//   2. node scripts/build-cities.mjs path/to/cities500.txt
//
// One line per place, biggest first:
//   id  name  asciiName  country  region  population  lat  lng  alias|alias|…
// asciiName is empty when it's just the name without accents; aliases are
// already normalised.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const source = process.argv[2];
if (!source) {
  console.error("Usage: node scripts/build-cities.mjs path/to/cities500.txt");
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

const places = [];
for (const line of readFileSync(source, "utf8").split("\n")) {
  const f = line.split("\t");
  if (f.length < 15 || GONE.has(f[7])) continue;
  places.push({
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
}
places.sort((a, b) => b.population - a.population || a.id - b.id);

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
