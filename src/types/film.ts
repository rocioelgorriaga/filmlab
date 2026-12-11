// Data model for filmlab (PRD v1.1 section 6.3 + v1.2 data levels).
// Built by scripts/build-films.mjs from data/tmdb, data/palettes and data/pilot/metrics.

export const SEGMENT_COUNT = 48;

/** Festival name as written in data/seed (open list: festivals are added by adding seed files). */
export type Festival = string;

export type FilmFormat = "Fiction" | "Documentary" | "Animation";

/**
 * How much visual data a film has (PRD v1.2):
 * - fingerprint: full film analysed (48 segments, ASL)
 * - palette: palette from 8+ still images
 * - insufficient: too few images yet; searchable but not plotted
 */
export type DataLevel = "fingerprint" | "palette" | "insufficient";

/** One of the 48 normalized slices of a film's runtime (0%–100%). */
export interface Segment {
  /** 1–48 */
  index: number;
  /** Characteristic color of the slice, e.g. "#3a5f7d" */
  hex: string;
  /** Perceived brightness of the slice, 0–100 */
  brightness: number;
}

export interface Award {
  prize: string;
  /** Person awarded, for acting/directing/writing prizes */
  recipient: string | null;
  /** The festival's top prize */
  main: boolean;
  /** Position in the festival's official award list (0 = top prize) */
  rank: number;
}

export interface PaletteColor {
  hex: string;
  /** Share of the (lit) image area this color covers, 0–1 */
  share: number;
}

export interface PaletteSource {
  kind: "tmdb" | "press";
  /** Number of images the palette was computed from */
  images: number;
}

export interface Film {
  /** Stable id used in URLs: festival-edition-title */
  id: string;
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  /** Release year (falls back to the festival edition) */
  year: number;
  runtimeMin: number | null;
  /** Main production country (origin country when known) */
  country: string;
  /** Every production country, origin first */
  countries: string[];
  director: string;
  festival: Festival;
  /** Festival edition year */
  edition: number;
  /** Won the festival's main prize */
  winner: boolean;
  /** Every competition award this film received (main prize included) */
  awards: Award[];
  /** Original language (English name), e.g. "Norwegian"; null until TMDB data includes it */
  language: string | null;
  /** Spoken languages listed on TMDB */
  languages: string[];
  format: FilmFormat;
  dataLevel: DataLevel;
  /** Up to 5 characteristic colors, most characteristic first */
  palette: PaletteColor[];
  paletteSource: PaletteSource | null;
  /** Mean brightness, CIE L* 0–100; null when there is not enough data */
  avgBrightness: number | null;
  /** Mean saturation, CIE chroma 0–100; null when there is not enough data */
  avgSaturation: number | null;
  /** Hue/chroma change between consecutive segments; fingerprint level only */
  colorVariation: number | null;
  /** Average shot length in seconds; fingerprint level only */
  asl: number | null;
  /** 48 segments; fingerprint level only */
  segments: Segment[] | null;
}

export interface Dataset {
  /** true while the site runs on simulated data */
  isMock: boolean;
  generatedAt: string;
  films: Film[];
}
