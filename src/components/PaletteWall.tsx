import Link from "next/link";
import { FESTIVALS, FESTIVAL_LABEL, analysed } from "@/lib/insights";
import { PaletteBar } from "./PaletteBar";

export function PaletteWall() {
  return (
    <section aria-labelledby="wall-title" className="mx-auto w-full max-w-5xl px-6 pb-16">
      <h2 id="wall-title" className="font-display text-2xl font-medium tracking-tight">
        Every palette
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        {analysed.length} films from the 2025 official competitions. Select one to open it.
      </p>
      {FESTIVALS.map((fe) => {
        const list = analysed.filter((f) => f.festival === fe).sort((a, b) => a.title.localeCompare(b.title));
        if (list.length === 0) return null;
        return (
          <div key={fe} className="mt-8">
            <h3 className="text-sm font-medium text-ink">{FESTIVAL_LABEL[fe]}</h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((f) => (
                <li key={f.id}>
                  <Link href={`/film/${f.id}`} className="group block">
                    <PaletteBar palette={f.palette} className="h-12" />
                    <span className="mt-1.5 block truncate text-sm text-ink group-hover:underline">
                      {f.title}
                      {f.winner && <span className="text-ink-soft"> · winner</span>}
                    </span>
                    <span className="block truncate text-xs text-ink-soft">{f.director}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
