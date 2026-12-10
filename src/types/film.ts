// Data model for Cine Data Lab (PRD v1.1, section 6.3).
// The ETL (or the mock generator in /scripts) produces JSON matching these types.

export const SEGMENT_COUNT = 48;

export type Festival = "Cannes" | "Venice" | "Berlin" | "San Sebastián" | "Locarno";

export type FilmFormat = "Fiction" | "Documentary" | "Animation";

/** One of the 48 normalized slices of a film's runtime (0%–100%). */
export interface Segment {
  /** 1–48 */
  index: number;
  /** Dominant color of the slice, e.g. "#3a5f7d" */
  hex: string;
  /** Perceived brightness of the slice, 0–100 */
  brightness: number;
}

export interface Film {
  /** Stable id used in URLs */
  id: string;
  /** TMDB id; null for mock data */
  tmdbId: number | null;
  title: string;
  year: number;
  runtimeMin: number;
  country: string;
  director: string;
  festival: Festival;
  /** Festival edition year */
  edition: number;
  /** Won the festival's main prize */
  winner: boolean;
  format: FilmFormat;
  /** Mean brightness across segments, 0–100 */
  avgBrightness: number;
  /** Mean saturation across segments, 0–100 */
  avgSaturation: number;
  /** How much the dominant color changes along the film, 0–100 */
  colorVariation: number;
  /** Average shot length in seconds; null when not available (Option B) */
  asl: number | null;
  segments: Segment[];
}

export interface Dataset {
  /** true while the site runs on simulated data */
  isMock: boolean;
  generatedAt: string;
  films: Film[];
}
