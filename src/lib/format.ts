import type { Film } from "@/types/film";

/** "Norway, France, Denmark" — or, compact, "Norway, France +5". */
export function countryLine(f: Film, max = Infinity): string {
  const list = f.countries.length ? f.countries : f.country ? [f.country] : [];
  if (list.length <= max) return list.join(", ");
  return `${list.slice(0, max).join(", ")} +${list.length - max}`;
}

export function awardLine(f: Film): string {
  return f.awards.map((a) => a.prize).join(" · ");
}
