import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackToExplorer } from "@/components/BackToExplorer";
import { DownloadPaletteButton } from "@/components/DownloadPaletteButton";
import { Fingerprint } from "@/components/Fingerprint";
import { PaletteBar } from "@/components/PaletteBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { competitionMedian, films, getFilm } from "@/lib/data";
import { METRICS } from "@/lib/metrics";
import { countryLine } from "@/lib/format";
import { percentile } from "@/lib/insights";
import { festivalLabel } from "@/lib/festivals";
import type { Film } from "@/types/film";

export function generateStaticParams() {
  return films.map((f) => ({ id: f.id }));
}

export async function generateMetadata(props: PageProps<"/film/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const film = getFilm(id);
  return { title: film ? `${film.title} · filmlab` : "Film not found · filmlab" };
}


function sourceNote(f: Film) {
  if (!f.paletteSource) return "No images analysed yet.";
  const n = f.paletteSource.images;
  return f.paletteSource.kind === "press"
    ? `Palette computed from ${n} official press stills.`
    : `Palette computed from ${n} still images listed on TMDB.`;
}

/** "Brighter than 85% of the competition." — plain-language position of the film. */
function compareLine(pct: number | null, key: string): string {
  if (pct === null) return "";
  const word: Record<string, [string, string]> = {
    brightness: ["Brighter", "Darker"],
    saturation: ["More vivid", "More muted"],
    runtime: ["Longer", "Shorter"],
    asl: ["Slower cutting", "Faster cutting"],
    "color-variation": ["More color change", "Less color change"],
  };
  const [up, down] = word[key] ?? ["Higher", "Lower"];
  return pct >= 50 ? `${up} than ${pct}% of the competition.` : `${down} than ${100 - pct}% of the competition.`;
}

export default async function FilmPage(props: PageProps<"/film/[id]">) {
  const { id } = await props.params;
  const film = getFilm(id);
  if (!film) notFound();
  // Comparisons are against the same festival year; color metrics only among films with enough images.
  const sameYear = films.filter((f) => f.edition === film.edition);
  const shownMetrics = METRICS.filter((m) => m.value(film) !== null);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
        <BackToExplorer />

        <h1 className="font-display mt-6 text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          {film.title}
        </h1>
        {film.originalTitle && <p className="mt-1 text-lg text-ink-soft italic">{film.originalTitle}</p>}
        <p className="mt-3 text-lg text-ink-soft">
          Directed by {film.director}. {film.format}
          {film.runtimeMin ? `, ${film.runtimeMin} min` : ""}.
        </p>
        {film.language && (
          <p className="text-ink-soft">
            Original language: {film.language}
            {film.languages.filter((l) => l !== film.language).length > 0
              ? ` (also ${film.languages.filter((l) => l !== film.language).join(", ")})`
              : ""}
            .
          </p>
        )}
        {film.countries.length > 0 && (
          <p className="text-ink-soft">
            {film.countries.length === 1 ? "Country" : "Countries"}: {countryLine(film)}.
          </p>
        )}
        <p className="text-ink-soft">{festivalLabel(film.festival)} {film.edition}, official competition.</p>
        {film.awards.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {film.awards.map((a) => (
              <li
                key={`${a.prize}-${a.recipient ?? ""}`}
                className={`rounded-full px-3 py-1 text-sm ${a.main ? "bg-ink text-paper" : "border border-rule bg-white text-ink"}`}
              >
                {a.prize}
                {a.recipient ? ` · ${a.recipient}` : ""}
              </li>
            ))}
          </ul>
        )}

        <section aria-labelledby="palette-title" className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <h2 id="palette-title" className="font-display text-2xl font-medium tracking-tight">
              Palette
            </h2>
            {film.dataLevel !== "insufficient" && <DownloadPaletteButton film={film} />}
          </div>
          {film.dataLevel === "insufficient" ? (
            <p className="mt-2 text-ink-soft">
              Not enough images of this film yet to compute a reliable palette
              {film.paletteSource ? ` (${film.paletteSource.images} found, 8 needed)` : ""}. It will be added
              to the chart once more stills are available.
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-ink-soft">
                The film&rsquo;s characteristic colors, weighted by how much of the image they cover and how vivid
                they are. {sourceNote(film)}
              </p>
              <div className="mt-4 rounded-md bg-white p-4 sm:p-6">
                <PaletteBar palette={film.palette} className="h-20 sm:h-28" />
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft tabular-nums">
                  {film.palette.map((c) => (
                    <li key={c.hex} className="flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block size-3 rounded-sm" style={{ backgroundColor: c.hex }} />
                      {c.hex}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>

        <section aria-labelledby="fingerprint-title" className="mt-10">
          <h2 id="fingerprint-title" className="font-display text-2xl font-medium tracking-tight">
            Fingerprint
          </h2>
          {film.segments ? (
            <>
              <p className="mt-1 text-sm text-ink-soft">
                The film split into 48 equal parts: the characteristic color of each part, and how bright it is.
              </p>
              <div className="mt-4 rounded-md bg-white p-4 sm:p-6">
                <Fingerprint film={film} />
              </div>
            </>
          ) : (
            <p className="mt-2 text-ink-soft">
              Coming later. The fingerprint and shot rhythm need the full film, analysed frame by frame.{" "}
              <Link href="/about" className="underline underline-offset-4 hover:text-ink">
                How the data works
              </Link>
            </p>
          )}
        </section>

        {shownMetrics.length > 0 && (
          <section aria-labelledby="metrics-title" className="mt-10">
            <h2 id="metrics-title" className="font-display text-2xl font-medium tracking-tight">
              Metrics
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {shownMetrics.map((m) => {
                const v = m.value(film)!;
                const unit = m.unit === "0–100" ? "" : ` ${m.unit}`;
                const peers = sameYear.filter((f) => m.value(f) !== null);
                return (
                  <div key={m.key} className="border-t border-rule pt-3">
                    <dt className="text-sm text-ink-soft">{m.label}</dt>
                    <dd className="mt-1 text-2xl text-ink">{`${v}${unit}`}</dd>
                    {peers.length >= 5 && (
                      <dd className="mt-1 text-sm text-ink-soft">
                        {compareLine(percentile(film, m.value), m.key)} Median of {peers.length} films ({film.edition}):{" "}
                        {competitionMedian(m.value, peers)}
                        {unit}.
                      </dd>
                    )}
                    <dd className="mt-1 text-sm text-ink-soft">{m.hint}</dd>
                  </div>
                );
              })}
            </dl>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
