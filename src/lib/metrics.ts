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
}

export const METRICS: Metric[] = [
  {
    key: "asl",
    label: "Average shot length",
    unit: "s",
    hint: "Average time between cuts. Higher means slower editing.",
    value: (f) => f.asl,
  },
  {
    key: "brightness",
    label: "Brightness",
    unit: "0–100",
    hint: "How light or dark the film looks on average.",
    value: (f) => f.avgBrightness,
  },
  {
    key: "saturation",
    label: "Saturation",
    unit: "0–100",
    hint: "How vivid the colors are, from muted to intense.",
    value: (f) => f.avgSaturation,
  },
  {
    key: "color-variation",
    label: "Color variation",
    unit: "0–100",
    hint: "How much the dominant color shifts along the film.",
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

export const DEFAULT_X = "asl";
export const DEFAULT_Y = "brightness";

export function getMetric(key: string | null, fallback: string): Metric {
  return METRICS.find((m) => m.key === key) ?? METRICS.find((m) => m.key === fallback)!;
}
