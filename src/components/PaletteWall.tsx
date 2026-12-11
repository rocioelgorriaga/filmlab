import Link from "next/link";
import { scopeLabel } from "@/lib/data";
import { festivalLabel } from "@/lib/festivals";
import { analysedIn, festivalsIn, type Edition } from "@/lib/insights";
import { PaletteBar } from "./PaletteBar";
import { Section } from "./Section";

export function PaletteWall({ edition }: { edition: Edition }) {
  const analysed = analysedIn(edition);
  return (
    <Section
      id="palettes"
      title="All palettes"
      intro={`${analysed.length} films from the ${scopeLabel(edition)} official competitions, by festival. Select one to open it.`}
    >
      {festivalsIn(edition).map((fe) => {
        const list = analysed
          .filter((f) => f.festival === fe)
          .sort((a, b) => b.edition - a.edition || a.title.localeCompare(b.title));
        if (list.length === 0) return null;
        return (
          <div key={fe} className="mt-8 first:mt-0">
            <h3 className="text-sm font-medium text-ink">{festivalLabel(fe)}</h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((f) => (
                <li key={f.id}>
                  <Link href={`/film/${f.id}`} className="group block">
                    <PaletteBar palette={f.palette} className="h-12" />
                    <span className="mt-1.5 block truncate text-sm text-ink group-hover:underline">
                      {f.title}
                      {f.awards.length > 0 && <span className="text-ink-soft"> · {f.awards.length === 1 ? "award" : `${f.awards.length} awards`}</span>}
                    </span>
                    <span className="block truncate text-xs text-ink-soft">
                      {edition === null ? `${f.edition} · ` : ""}
                      {f.director}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <div className="pb-16" />
    </Section>
  );
}
