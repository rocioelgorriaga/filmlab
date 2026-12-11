import Link from "next/link";
import { filmsIn, scopeLabel } from "@/lib/data";
import { awardsByFestival, type Edition } from "@/lib/insights";
import { PaletteBar } from "./PaletteBar";
import { Section } from "./Section";

export function Awards({ edition }: { edition: Edition }) {
  const { groups, total, shown } = awardsByFestival(edition);
  // Some festivals (e.g. a non-competitive main slate) give no prizes: say so instead of leaving a gap.
  const none = groups.filter((g) => filmsIn(edition).every((f) => f.festival !== g.festival || f.awards.length === 0));
  return (
    <Section
      id="awards"
      title="Awards"
      intro={`The ${scopeLabel(edition)} prizes, top prize first.${
        none.length ? ` ${none.map((g) => g.label).join(" and ")} ${none.length > 1 ? "give" : "gives"} no prizes.` : ""
      } ${
        shown < total ? `${shown} of ${total} shown: films without enough images yet are left out. ` : ""
      }Select a film to open it.`}
    >
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {groups.filter((g) => g.rows.length > 0).map((g) => (
          <div key={g.festival} className="rounded-md bg-white p-5">
            <h3 className="font-medium text-ink">{g.label}</h3>
            <ul className="mt-3 space-y-3">
              {g.rows.map((r) => (
                <li key={`${r.film.id}-${r.prize}`}>
                  <Link href={`/film/${r.film.id}`} className="group grid grid-cols-[3.5rem_1fr] items-center gap-3">
                    <PaletteBar palette={r.film.palette} className="h-6" />
                    <span className="min-w-0">
                      <span className={`block text-xs ${r.main ? "font-medium text-ink" : "text-ink-soft"}`}>
                        {edition === null ? `${r.film.edition} · ` : ""}
                        {r.prize}
                      </span>
                      <span className="block truncate text-sm text-ink group-hover:underline">{r.film.title}</span>
                      {r.recipient && <span className="block truncate text-xs text-ink-soft">{r.recipient}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
