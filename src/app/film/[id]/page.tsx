import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToExplorer } from "@/components/BackToExplorer";
import { Fingerprint } from "@/components/Fingerprint";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { competitionMedian, films, getFilm } from "@/lib/data";
import { METRICS } from "@/lib/metrics";

export function generateStaticParams() {
  return films.map((f) => ({ id: f.id }));
}

export async function generateMetadata(props: PageProps<"/film/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const film = getFilm(id);
  return { title: film ? `${film.title} · filmlab` : "Film not found · filmlab" };
}

export default async function FilmPage(props: PageProps<"/film/[id]">) {
  const { id } = await props.params;
  const film = getFilm(id);
  if (!film) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
        <BackToExplorer />

        <h1 className="font-display mt-6 text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          {film.title}
        </h1>
        <p className="mt-3 text-lg text-ink-soft">
          {film.director}, {film.country}. {film.format}, {film.runtimeMin} min.
        </p>
        <p className="text-ink-soft">
          {film.festival} {film.edition}, official competition{film.winner ? ", main prize winner" : ""}.
        </p>

        <section aria-labelledby="fingerprint-title" className="mt-10">
          <h2 id="fingerprint-title" className="font-display text-2xl font-medium tracking-tight">
            Fingerprint
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">
            The film split into 48 equal parts: the dominant color of each part, and how bright it is.
          </p>
          <div className="mt-4 rounded-md bg-white p-4 sm:p-6">
            <Fingerprint film={film} />
          </div>
        </section>

        <section aria-labelledby="metrics-title" className="mt-10">
          <h2 id="metrics-title" className="font-display text-2xl font-medium tracking-tight">
            Metrics
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {METRICS.map((m) => {
              const v = m.value(film);
              const unit = m.unit === "0–100" ? "" : ` ${m.unit}`;
              return (
                <div key={m.key} className="border-t border-rule pt-3">
                  <dt className="text-sm text-ink-soft">{m.label}</dt>
                  <dd className="mt-1 text-2xl text-ink">
                    {v === null ? "Not available" : `${v}${unit}`}
                  </dd>
                  <dd className="mt-1 text-sm text-ink-soft">
                    Competition median: {competitionMedian(m.value)}
                    {unit}
                  </dd>
                  <dd className="mt-1 text-sm text-ink-soft">{m.hint}</dd>
                </div>
              );
            })}
          </dl>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
