import Link from "next/link";
import { FESTIVAL_LABEL, winners } from "@/lib/insights";
import { PaletteBar } from "./PaletteBar";

export function Winners() {
  return (
    <section aria-labelledby="winners-title" className="mx-auto w-full max-w-5xl px-6 pb-14">
      <h2 id="winners-title" className="font-display text-2xl font-medium tracking-tight">
        The five winners
      </h2>
      <p className="mt-1 text-sm text-ink-soft">The palettes of each festival&rsquo;s top prize in 2025.</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {winners.map((f) => (
          <li key={f.id}>
            <Link href={`/film/${f.id}`} className="group block rounded-md bg-white p-4 hover:ring-1 hover:ring-ink-soft">
              {f.dataLevel === "insufficient" ? (
                <div className="flex h-24 items-center rounded-sm bg-paper px-3 text-xs text-ink-soft">
                  Not enough images yet
                </div>
              ) : (
                <PaletteBar palette={f.palette} className="h-24" />
              )}
              <p className="mt-3 text-sm text-ink-soft">{FESTIVAL_LABEL[f.festival]}</p>
              <p className="font-medium leading-snug text-ink group-hover:underline">{f.title}</p>
              <p className="text-sm text-ink-soft">{f.director}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
