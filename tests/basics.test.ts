import { describe, expect, it } from "vitest";
import { getCityById, nameVariants, resolveCity, searchCities } from "@/lib/cities";
import { countryCodeFromName } from "@/lib/country";
import { contactUrl, normalizeHandle } from "@/lib/contacts";
import { cityLabel } from "@/lib/text";
import { ageAt, parseBirthDate, signFromDate } from "@/lib/zodiac";

describe("zodiac", () => {
  it("handles sign boundaries", () => {
    expect(signFromDate(7, 22)).toBe("cancer");
    expect(signFromDate(7, 23)).toBe("leo");
    expect(signFromDate(12, 31)).toBe("capricorn");
    expect(signFromDate(1, 19)).toBe("capricorn");
    expect(signFromDate(1, 20)).toBe("aquarius");
    expect(signFromDate(3, 21)).toBe("aries");
  });

  it("computes age at the reference date", () => {
    const ref = new Date(Date.UTC(2026, 11, 1));
    expect(ageAt({ year: 2002, month: 8, day: 10 }, ref)).toBe(24);
    expect(ageAt({ year: 2002, month: 12, day: 2 }, ref)).toBe(23);
    expect(ageAt({ year: 2002, month: 12, day: 1 }, ref)).toBe(24);
  });

  it("rejects impossible dates", () => {
    expect(parseBirthDate("2002-02-30")).toBeNull();
    expect(parseBirthDate("02-02-2002")).toBeNull();
    expect(parseBirthDate("2000-02-29")).toEqual({ year: 2000, month: 2, day: 29 });
  });
});

describe("contacts", () => {
  it("unwraps profile URLs and @handles", () => {
    expect(normalizeHandle("instagram", "https://www.instagram.com/some.one/?hl=en")).toBe("some.one");
    expect(normalizeHandle("instagram", "@some.one")).toBe("some.one");
    expect(normalizeHandle("tiktok", "https://www.tiktok.com/@dancer_1")).toBe("dancer_1");
    expect(normalizeHandle("x", "twitter.com/jack")).toBe("jack");
    expect(normalizeHandle("spotify", "https://open.spotify.com/user/abc123?si=x")).toBe("abc123");
    expect(normalizeHandle("snapchat", "snapchat.com/add/snappy")).toBe("snappy");
    expect(normalizeHandle("whatsapp", "+32 470 12-34-56")).toBe("+32470123456");
  });

  it("rejects invalid handles", () => {
    expect(normalizeHandle("x", "this_handle_is_way_too_long")).toBeNull();
    expect(normalizeHandle("instagram", "has space")).toBeNull();
    expect(normalizeHandle("telegram", "abc")).toBeNull();
    expect(normalizeHandle("other", "<script>")).toBeNull();
  });

  it("builds profile links", () => {
    expect(contactUrl({ platform: "tiktok", handle: "dancer_1" })).toBe("https://www.tiktok.com/@dancer_1");
    expect(contactUrl({ platform: "whatsapp", handle: "+32470123456" })).toBe("https://wa.me/32470123456");
    expect(contactUrl({ platform: "discord", handle: "someone" })).toBeNull();
  });
});

describe("cities", () => {
  it("resolves a Wrapped location string", () => {
    const city = resolveCity("Brussels, Belgium");
    expect(city).toMatchObject({ name: "Brussels", country: "BE", countryName: "Belgium" });
    expect(getCityById(city!.id)?.name).toBe("Brussels");
  });

  it("autocompletes by prefix, biggest first", () => {
    expect(searchCities("Bruss")[0].name).toBe("Brussels");
    expect(searchCities("Istanbul")[0].country).toBe("TR");
    expect(searchCities("Istanbul, Turkey")[0].country).toBe("TR");
    expect(searchCities("b")).toEqual([]);
  });

  it("names the state when same-named towns would look identical", () => {
    const lisbons = searchCities("Lisbon");
    expect(cityLabel(lisbons[0])).toBe("Lisbon, Portugal");
    const american = lisbons.filter((c) => c.country === "US");
    expect(american.length).toBeGreaterThan(1);
    expect(american.every((c) => /^[A-Z]{2}$/.test(c.region ?? ""))).toBe(true);
    expect(cityLabel(american[0])).toMatch(/^Lisbon, [A-Z]{2}, United States$/);
    // Numeric region codes mean nothing to people, so they're left out.
    expect(searchCities("Berlin")[0].region).toBeUndefined();
  });

  it("reads a US state after the city, by name or two letters", () => {
    for (const query of ["Dover, DE", "Dover, Delaware", "Dover, DE, US", "Dover, Delaware, United States"]) {
      expect(searchCities(query)[0]).toMatchObject({ name: "Dover", region: "DE", country: "US" });
    }
    expect(searchCities("Lewes, DE")[0]).toMatchObject({ name: "Lewes", region: "DE" });
    expect(searchCities("Wilmington, Delaware")[0]).toMatchObject({ name: "Wilmington", region: "DE" });
    // Two letters that are a country too still find that country's cities.
    expect(searchCities("Berlin, DE")[0]).toMatchObject({ name: "Berlin", country: "DE" });
    expect(searchCities("Toronto, CA")[0]).toMatchObject({ name: "Toronto", country: "CA" });
    expect(searchCities("Los Angeles, CA")[0]).toMatchObject({ name: "Los Angeles", region: "CA" });
  });

  it("reads Canadian provinces and Australian states", () => {
    expect(searchCities("London, ON")[0]).toMatchObject({ name: "London", country: "CA", region: "ON" });
    expect(searchCities("Perth, WA")[0]).toMatchObject({ name: "Perth", country: "AU", region: "WA" });
    expect(searchCities("Perth, WA, Australia")[0]).toMatchObject({ name: "Perth", country: "AU" });
    expect(searchCities("Vancouver, BC")[0]).toMatchObject({ name: "Vancouver", country: "CA" });
    expect(searchCities("St. John's, NL")[0]).toMatchObject({ name: "St. John's", country: "CA" });
    expect(searchCities("Sydney, NSW")[0]).toMatchObject({ name: "Sydney", country: "AU", region: "NSW" });
  });

  it("still finds the place when the region after it isn't one we know", () => {
    // NL is the Netherlands to us; here it's Nuevo León.
    expect(searchCities("Monterrey, NL")[0]).toMatchObject({ name: "Monterrey", country: "MX" });
    // But no loose spelling elsewhere for a place we don't have.
    expect(searchCities("Qwxtown, VA")).toEqual([]);
  });

  it("knows small US places, and tells same-named ones apart", () => {
    for (const query of ["Raphine", "Raphine, VA", "Raphine, Virginia"]) {
      expect(searchCities(query)[0]).toMatchObject({ name: "Raphine", region: "VA", country: "US" });
    }
    expect(resolveCity("Raphine, United States")).toMatchObject({ name: "Raphine", region: "VA" });
    // Tiny places never push the big ones down.
    expect(searchCities("Paris")[0]).toMatchObject({ name: "Paris", country: "FR" });
    const greenvilles = searchCities("Greenville, VA");
    expect(greenvilles.length).toBe(2);
    expect(greenvilles.every((c) => c.near)).toBe(true);
    expect(greenvilles[0].near).not.toBe(greenvilles[1].near);
  });

  it("understands short forms, abbreviations and metro areas", () => {
    expect(searchCities("NYC")[0]).toMatchObject({ name: "New York City" });
    expect(searchCities("LA")[0]).toMatchObject({ name: "Los Angeles", region: "CA" });
    expect(searchCities("Mt. Pleasant, SC")[0]).toMatchObject({ name: "Mount Pleasant", region: "SC" });
    expect(searchCities("Dallas-Fort Worth").map((c) => c.name)).toEqual(["Dallas", "Fort Worth"]);
    // "Frankfurt" mostly means Frankfurt am Main, not Frankfurt (Oder).
    expect(searchCities("Frankfurt")[0]).toMatchObject({ name: "Frankfurt am Main" });
    expect(searchCities("Frankfurt, Germany")[0]).toMatchObject({ name: "Frankfurt am Main" });
  });

  it("offers a state's towns when someone types the state", () => {
    const delaware = searchCities("Delaware");
    const towns = delaware.filter((c) => c.region === "DE").map((c) => c.name);
    expect(towns).toEqual(expect.arrayContaining(["Wilmington", "Dover", "Newark"]));
    expect(searchCities("Delaware, US").filter((c) => c.region === "DE").length).toBeGreaterThan(3);
  });

  it("finds a city with or without its \"City\"", () => {
    // GeoNames calls it "Marikina City"; older data didn't have it at all.
    for (const query of ["Marikina City", "Marikina", "Marikina City, Philippines"]) {
      expect(searchCities(query)[0]).toMatchObject({ name: "Marikina City", country: "PH" });
    }
    expect(resolveCity("Marikina City, Philippines")).toMatchObject({ name: "Marikina City", country: "PH" });
    // And the other way round: typed with "City", called plain "Taguig".
    expect(searchCities("Taguig City")[0]).toMatchObject({ name: "Taguig", country: "PH" });
    expect(searchCities("Pasig")[0]).toMatchObject({ name: "Pasig City", country: "PH" });
  });

  it("forgives a typo and finds later words of a name", () => {
    expect(searchCities("Marikna")[0]).toMatchObject({ name: "Marikina City" });
    expect(searchCities("Tangerang Selatan")[0]).toMatchObject({ name: "South Tangerang", country: "ID" });
    expect(searchCities("Zzzzqx")).toEqual([]);
  });

  it("doesn't let a tiny exact namesake beat a big city being typed", () => {
    expect(searchCities("Lo")[0].name).toBe("London");
    expect(searchCities("Ber")[0].name).toBe("Berlin");
    expect(searchCities("Bru")[0].name).toBe("Brussels");
    expect(searchCities("Wien")[0].name).toBe("Vienna");
    expect(searchCities("Brooklyn")[0]).toMatchObject({ country: "US", region: "NY" });
  });
});

describe("localized places", () => {
  it("recognises the country in the card's language", () => {
    expect(resolveCity("Lucerna, Svizzera")).toMatchObject({ name: "Luzern", country: "CH" });
    expect(resolveCity("Lucerne, Switzerland")).toMatchObject({ name: "Luzern", country: "CH" });
    expect(resolveCity("Milano, Italia")).toMatchObject({ name: "Milan", country: "IT" });
    expect(resolveCity("Oxford, England")).toMatchObject({ name: "Oxford", country: "GB" });
    expect(resolveCity("Victorville, USA")).toMatchObject({ country: "US" });
  });

  it("lets the user pick instead of guessing when the country is unknown", () => {
    expect(resolveCity("Lucerna, Qwertyland")).toBeNull();
    // Autocomplete still offers something to choose from.
    expect(searchCities("Lucerna, Qwertyland").length).toBeGreaterThan(0);
  });

  it("reads Germany as DE, not the retired East German code", () => {
    expect(countryCodeFromName("Germany")).toBe("DE");
    expect(countryCodeFromName("Almanya")).toBe("DE");
    expect(countryCodeFromName("Myanmar")).toBe("MM");
    expect(resolveCity("Mainz, Germany")).toMatchObject({ name: "Mainz", country: "DE" });
    expect(searchCities("Stuttgart, Germany")[0]).toMatchObject({ name: "Stuttgart", country: "DE" });
  });

  it("finds bilingual cities by either name, in either order", () => {
    for (const query of ["Vitoria", "Gasteiz", "Vitoria-Gasteiz", "Vitoria-Gasteiz, Spain"]) {
      expect(searchCities(query).map((c) => c.id)).toContain(3104499);
    }
    expect(resolveCity("Vitoria-Gasteiz, Spain")).toMatchObject({ id: 3104499 });
    expect(resolveCity("San Sebastián, España")).toMatchObject({ country: "ES", name: "Donostia / San Sebastián" });
    expect(nameVariants("Frankfurt (Oder)")).toContain("frankfurt");
  });

  it("reads place names OCR split or cut short at a line break", () => {
    expect(resolveCity("Kuwait, City, Kuwait")).toMatchObject({ name: "Kuwait City", country: "KW" });
    expect(resolveCity("San Pedro, Sula, Honduras")).toMatchObject({ name: "San Pedro Sula", country: "HN" });
    expect(resolveCity("Auckland, New")).toMatchObject({ name: "Auckland", country: "NZ" });
    expect(resolveCity("Seoul, South")).toMatchObject({ name: "Seoul", country: "KR" });
    expect(resolveCity("Ho Chi Minh City, Viet")).toMatchObject({ country: "VN" });
    expect(resolveCity("Barcelona, Spain T P")).toMatchObject({ name: "Barcelona", country: "ES" });
    expect(resolveCity("Amsterdam, Netheriands")).toMatchObject({ name: "Amsterdam", country: "NL" });
    expect(resolveCity("Dubai, UAE")).toMatchObject({ name: "Dubai", country: "AE" });
    expect(resolveCity("Santiago de los, Caballeros")).toMatchObject({ country: "DO" });
  });

  it("knows cities by their names in other languages", () => {
    expect(resolveCity("Wien, Österreich")).toMatchObject({ name: "Vienna", country: "AT" });
    expect(resolveCity("Londres, Inglaterra")).toMatchObject({ name: "London", country: "GB" });
    expect(resolveCity("Parigi, Francia")).toMatchObject({ name: "Paris", country: "FR" });
    expect(resolveCity("Esmirna, Turquía")).toMatchObject({ name: "İzmir", country: "TR" });
    expect(resolveCity("Hull, Inghilterra")).toMatchObject({ name: "Kingston upon Hull" });
    expect(searchCities("Estocolmo")[0]).toMatchObject({ name: "Stockholm" });
  });

  it("never lets another language's name beat a city's own", () => {
    // GeoNames lists "Bienne" for Vienna too.
    expect(searchCities("Bienne")[0]).toMatchObject({ name: "Biel/Bienne", country: "CH" });
    expect(searchCities("Ber")[0]).toMatchObject({ name: "Berlin" });
    expect(searchCities("Lo")[0]).toMatchObject({ name: "London" });
  });

  it("prefers a whole-word start to a loose spelling, but never guesses twice", () => {
    expect(resolveCity("New York, USA")).toMatchObject({ name: "New York City" });
    // A guessed country only takes an exact city name.
    expect(resolveCity("Cayenne, Frans")).toMatchObject({ name: "Cayenne", country: "GF" });
  });
});
