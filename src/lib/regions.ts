import { normalizeText } from "./text";

/**
 * States and provinces people write after a city ("Dover, DE", "London, ON",
 * "Perth, WA"). `code` is GeoNames' region code for the country: the postal
 * code in the US, a number in Canada and Australia. `short` is what people write.
 */
export interface Region {
  country: string;
  code: string;
  short: string;
  name: string;
}

const US: Array<[string, string]> = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
];

const CA: Array<[string, string, string]> = [
  ["01", "AB", "Alberta"], ["02", "BC", "British Columbia"], ["03", "MB", "Manitoba"],
  ["04", "NB", "New Brunswick"], ["05", "NL", "Newfoundland and Labrador"], ["07", "NS", "Nova Scotia"],
  ["08", "ON", "Ontario"], ["09", "PE", "Prince Edward Island"], ["10", "QC", "Quebec"],
  ["11", "SK", "Saskatchewan"], ["12", "YT", "Yukon"], ["13", "NT", "Northwest Territories"], ["14", "NU", "Nunavut"],
];

const AU: Array<[string, string, string]> = [
  ["01", "ACT", "Australian Capital Territory"], ["02", "NSW", "New South Wales"], ["03", "NT", "Northern Territory"],
  ["04", "QLD", "Queensland"], ["05", "SA", "South Australia"], ["06", "TAS", "Tasmania"], ["07", "VIC", "Victoria"],
  ["08", "WA", "Western Australia"],
];

export const REGIONS: Region[] = [
  ...US.map(([code, name]) => ({ country: "US", code, short: code, name })),
  ...CA.map(([code, short, name]) => ({ country: "CA", code, short, name })),
  ...AU.map(([code, short, name]) => ({ country: "AU", code, short, name })),
];

/** Other ways people write a region's name. */
const EXTRA_NAMES: Record<string, string[]> = {
  "US DC": ["washington dc", "d c"],
  "CA 05": ["newfoundland"],
  "CA 09": ["pei"],
  "CA 13": ["nwt"],
  "AU 06": ["tassie"],
};

let byText: Map<string, Region[]> | null = null;
let byFullName: Map<string, Region> | null = null;

function tables() {
  if (byText && byFullName) return { byText, byFullName };
  byText = new Map();
  byFullName = new Map();
  for (const region of REGIONS) {
    const names = [region.name, ...(EXTRA_NAMES[`${region.country} ${region.code}`] ?? [])].map(normalizeText);
    for (const key of [normalizeText(region.short), ...names]) {
      byText.set(key, [...(byText.get(key) ?? []), region]);
    }
    for (const key of names) byFullName.set(key, region);
  }
  return { byText, byFullName };
}

/** "DE", "Delaware", "ON" or "WA" (Washington or Western Australia) -> the regions it could mean. */
export function regionsNamed(value: string): Region[] {
  return tables().byText.get(normalizeText(value)) ?? [];
}

/** Only a region's full name, never its letters: "Delaware" -> Delaware, "de" -> null. */
export function regionFromFullName(value: string): Region | null {
  return tables().byFullName.get(normalizeText(value)) ?? null;
}

/** What to show for a place's region: "DE" or "ON". GeoNames' numbers mean nothing to people. */
export function regionLabel(country: string, code: string): string | undefined {
  const known = REGIONS.find((r) => r.country === country && r.code === code);
  if (known) return known.short;
  return /^[A-Z]{2,3}$/.test(code) ? code : undefined;
}
