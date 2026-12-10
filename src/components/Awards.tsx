import Link from "next/link";
import { awardsByFestival } from "@/lib/insights";
import { PaletteBar } from "./PaletteBar";
import { Section } from "./Section";

export function Awards() {
  const groups = awardsByFestival();
  const total = groups.reduce((n, g) => n + g.rows.length, 0);
  return (
    <Section
      id="awards"
      title="Awards"
      intro={`All ${total} prizes of the five official competitions, top prize first. Select a film to open it.`}
    >
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g.festival} className="rounded-md bg-white p-5">
            <h3 className="font-medium text-ink">{g.label}</h3>
            <ul className="mt-3 space-y-3">
              {g.rows.map((r) => (
                <li key={`${r.film.id}-${r.prize}`}>
                  <Link href={`/film/${r.film.id}`} className="group grid grid-cols-[3.5rem_1fr] items-center gap-3">
                    {r.film.dataLevel === "insufficient" ? (
                      <span className="h-6 rounded-sm bg-paper" aria-hidden="true" />
                    ) : (
                      <PaletteBar palette={r.film.palette} className="h-6" />
                    )}
                    <span className="min-w-0">
                      <span className={`block text-xs ${r.main ? "font-medium text-ink" : "text-ink-soft"}`}>{r.prize}</span>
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
