import type { Film } from "@/types/film";

// Numeric metrics that can go on the explorer axes (PRD 4.1).
// `key` is what appears in the URL, so keep it short and stable.
export interface Metric {
  key: string;
  label: string;
  unit: string;
  /** One-line plain-language definition (used in hints and the glossary later) */
  hint: string;
  value: (f: Film) => number | null;
  /** Measured from images: only films with enough images have it */
  visual?: boolean;
}

export const METRICS: Metric[] = [
  {
    key: "asl",
    visual: true,
    label: "Average shot length",
    unit: "s",
    hint: "Average time between cuts. Higher means slower editing. Needs the full film.",
    value: (f) => f.asl,
  },
  {
    key: "brightness",
    visual: true,
    label: "Brightness",
    unit: "0–100",
    hint: "How light or dark the film looks on average (CIE lightness).",
    value: (f) => f.avgBrightness,
  },
  {
    key: "saturation",
    visual: true,
    label: "Saturation",
    unit: "0–100",
    hint: "How vivid the colors are, from black and white (0) to intense.",
    value: (f) => f.avgSaturation,
  },
  {
    key: "color-variation",
    visual: true,
    label: "Color variation",
    unit: "0–100",
    hint: "How much the characteristic color shifts along the film. Needs the full film.",
    value: (f) => f.colorVariation,
  },
  {
    key: "runtime",
    label: "Runtime",
    unit: "min",
    hint: "Length of the film.",
    value: (f) => f.runtimeMin,
  },
];

// Number of producing countries: a numeric view of co-production.
METRICS.push({
  key: "countries",
  label: "Co-producing countries",
  unit: "",
  hint: "How many countries produced the film.",
  value: (f) => (f.countries.length ? f.countries.length : null),
});

export const DEFAULT_X = "saturation";
export const DEFAULT_Y = "brightness";

/** Metrics with enough films to plot (others appear once full-film analyses exist). */
export function availableMetrics(films: Film[], minFilms = 5): Metric[] {
  return METRICS.filter((m) => films.filter((f) => m.value(f) !== null).length >= minFilms);
}

export function getMetric(key: string | null, fallback: string, from: Metric[] = METRICS): Metric {
  return from.find((m) => m.key === key) ?? from.find((m) => m.key === fallback) ?? from[0];
}
