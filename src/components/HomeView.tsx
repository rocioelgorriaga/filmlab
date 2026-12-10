import { Suspense } from "react";
import Link from "next/link";
import { Awards } from "@/components/Awards";
import { DataInsights } from "@/components/DataInsights";
import { Explorer } from "@/components/Explorer";
import { FestivalCompare } from "@/components/FestivalCompare";
import { GuessTheFilm } from "@/components/GuessTheFilm";
import { HowToRead } from "@/components/HowToRead";
import { PaletteBar } from "@/components/PaletteBar";
import { PaletteWall } from "@/components/PaletteWall";
import { SectionNav } from "@/components/SectionNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { YearSelect } from "@/components/YearSelect";
import { EDITIONS, filmsIn, scopeLabel } from "@/lib/data";
import { analysedIn, colorFamilies, heroFilm, insights, keyNumbers, type Edition } from "@/lib/insights";

// The home, for one edition (/2025) or all of them (/): a narrative scroll that explains first and then lets
// people explore (hero → how to read → findings → explore → festivals → awards → game → all palettes).
export function HomeView({ edition }: { edition: Edition }) {
  const scope = scopeLabel(edition);
  const hero = heroFilm(edition);
  const pool = filmsIn(edition);
  const example =
    pool.find((f) => f.id === "cannes-2025-the-secret-agent" && f.palette.length) ??
    [...analysedIn(edition)].sort((a, b) => b.avgSaturation! - a.avgSaturation!)[Math.floor(analysedIn(edition).length / 5)];
  const guessable = analysedIn(edition).map(({ id, title, director, festival, palette }) => ({ id, title, director, festival, palette }));

  return (
    <>
      <SiteHeader />

      <div className="mx-auto w-full max-w-5xl px-6 pt-6 pb-10 sm:pt-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="font-display max-w-2xl text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
            Explore cinema by its visual structure.
          </h1>
          {EDITIONS.length > 1 && <YearSelect editions={EDITIONS} current={edition} />}
        </div>
        <p className="mt-5 text-lg leading-8 text-ink-soft">
          The colors and light of the {scope} official competitions of Cannes, Venice, the Berlinale, San Sebastián
          and Locarno, measured film by film.
        </p>
        {hero && (
          <figure className="mt-10">
            <PaletteBar palette={hero.palette} className="h-24 sm:h-32" />
            <figcaption className="mt-2 text-sm text-ink-soft">
              The palette of{" "}
              <Link href={`/film/${hero.id}`} className="text-ink underline underline-offset-4">
                {hero.title}
              </Link>
              , {hero.festival === "Cannes" ? "Palme d’Or" : "top prize"} {hero.edition}.
            </figcaption>
          </figure>
        )}
        <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {keyNumbers(edition).map((k) => (
            <div key={k.label}>
              <dt className="text-sm text-ink-soft">{k.label}</dt>
              <dd className="font-display text-4xl text-ink tabular-nums">{k.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <SectionNav />

      <main className="flex-1">
        {analysedIn(edition).length >= 5 ? (
          <>
            <HowToRead example={example} edition={edition} />
            <DataInsights items={insights(edition)} families={colorFamilies(edition).parts} scope={scope} />
          </>
        ) : (
          <p className="mx-auto w-full max-w-5xl px-6 pt-14 text-ink-soft">
            Palettes for {scope} are still being computed. Meanwhile, films can be found with search.
          </p>
        )}
        <Suspense fallback={<div className="mx-auto h-[600px] w-full max-w-5xl px-6" aria-hidden="true" />}>
          <Explorer edition={edition} />
        </Suspense>
        <FestivalCompare edition={edition} />
        <Awards edition={edition} />
        {guessable.length >= 4 && <GuessTheFilm films={guessable} scope={scope} />}
        <PaletteWall edition={edition} />
      </main>

      <SiteFooter />
    </>
  );
}
