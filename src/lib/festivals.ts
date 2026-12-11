import type { Festival, Film } from "@/types/film";

// Festivals are an open list: any festival in data/seed shows up on the site. This config only adds
// display details. A festival missing here still works (its name is used as label, no host language).
export interface FestivalInfo {
  /** Name used in the sentence and tables ("Berlinale") */
  label: string;
  /** Host country, as in Film.countries */
  country: string;
  /** Languages of the host country (TMDB English names), for the "local language" share */
  hostLanguages: string[];
  /** Name of the top prize */
  topPrize: string;
}

export const FESTIVAL_INFO: Record<string, FestivalInfo> = {
  Cannes: { label: "Cannes", country: "France", hostLanguages: ["French"], topPrize: "Palme d’Or" },
  Venice: { label: "Venice", country: "Italy", hostLanguages: ["Italian"], topPrize: "Golden Lion" },
  Berlin: { label: "Berlinale", country: "Germany", hostLanguages: ["German"], topPrize: "Golden Bear" },
  "San Sebastián": { label: "San Sebastián", country: "Spain", hostLanguages: ["Spanish", "Basque", "Catalan", "Galician"], topPrize: "Golden Shell" },
  Locarno: { label: "Locarno", country: "Switzerland", hostLanguages: ["German", "French", "Italian", "Romansh"], topPrize: "Golden Leopard" },
};

/** Preferred display order; festivals not listed go after, alphabetically. */
const ORDER = Object.keys(FESTIVAL_INFO);

export function festivalsOf(films: Film[]): Festival[] {
  const names = [...new Set(films.map((f) => f.festival))];
  const rank = (n: string) => (ORDER.includes(n) ? ORDER.indexOf(n) : ORDER.length);
  return names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export const festivalLabel = (f: Festival) => FESTIVAL_INFO[f]?.label ?? f;
export const topPrize = (f: Festival) => FESTIVAL_INFO[f]?.topPrize ?? "top prize";
export const hostLanguages = (f: Festival) => FESTIVAL_INFO[f]?.hostLanguages ?? [];

/** "Cannes, Venice, the Berlinale, San Sebastián and Locarno" */
export function festivalSentence(list: Festival[]): string {
  const names = list.map((f) => (f === "Berlin" ? "the Berlinale" : festivalLabel(f)));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}
