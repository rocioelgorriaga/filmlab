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

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Median of a metric across every film that has it (null values skipped). */
export function competitionMedian(value: (f: Film) => number | null): number {
  const vals = films.map(value).filter((v): v is number => v !== null);
  return Math.round(median(vals) * 10) / 10;
}
