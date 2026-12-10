import raw from "@/data/films.json";
import type { Dataset, Film } from "@/types/film";

// Single entry point for film data. Swap films.json for the real ETL output
// (same shape) and nothing else in the UI needs to change.
const dataset = raw as Dataset;

export const isMockData = dataset.isMock;
export const films: Film[] = dataset.films;

export function getFilm(id: string): Film | undefined {
  return films.find((f) => f.id === id);
}
