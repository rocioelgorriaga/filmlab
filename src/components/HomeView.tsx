import { Suspense } from "react";
import Link from "next/link";
import { Awards } from "@/components/Awards";
import { ColorFamilies } from "@/components/ColorFamilies";
import { InsightCards } from "@/components/InsightCards";
import { LanguageChart } from "@/components/LanguageChart";
import { LengthChart } from "@/components/LengthChart";
import { Section } from "@/components/Section";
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
import {
  analysedIn,
  colorFamilies,
  colorInsights,
  festivalsSentence,
  heroFilm,
  highlights,
  hm,
  keyNumbers,
  languageInsights,
  languageStats,
  lengthInsights,
  lengthStats,
  LONG,
  prizeLabel,
  type Edition,
} from "@/lib/insights";

// The home, for one edition (/2025) or all of them (/): a narrative scroll. Highlights first, then one chapter
// per lens (color, length, language), then the tools to explore and compare (explorer, festivals, awards, game,
// all palettes). Festivals are an open list: every sentence is built from the data.
export function HomeView({ edition }: { edition: Edition }) {
  const scope = scopeLabel(edition);
  const hero = heroFilm(edition);
  const pool = filmsIn(edition);
  const example =
    pool.find((f) => f.id === "cannes-2025-the-secret-agent" && f.palette.length) ??
    [...analysedIn(edition)].sort((a, b) => b.avgSaturation! - a.avgSaturation!)[Math.floor(analysedIn(edition).length / 5)];
  // A film selected by two festivals appears once in the game.
  const seen = new Set<string | number>();
  const guessable = analysedIn(edition)
    .filter((f) => !seen.has(f.tmdbId ?? f.id) && Boolean(seen.add(f.tmdbId ?? f.id)))
    .map(({ id, title, director, festival, palette }) => ({ id, title, director, festival, palette }));
  const length = lengthStats(edition);
  const lengthRows = length.rows
    .filter((r) => r.films.length)
    .map((r) => ({
      ...r,
      films: r.films.map((f) => ({ id: f.id, title: f.title, runtime: f.runtimeMin!, winner: f.winner, edition: f.edition })),
    }));
  const lang = languageStats(edition);
  const colorFindings = colorInsights(edition).filter((i) => i.lens === "color");

  return (
    <>
      <SiteHeader />

      <div className="mx-auto w-full max-w-5xl px-6 pt-6 pb-10 sm:pt-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="font-display max-w-2xl text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
            What film festivals choose to show, in data.
          </h1>
          {EDITIONS.length > 1 && <YearSelect editions={EDITIONS} current={edition} />}
        </div>
        <p className="mt-5 text-lg leading-8 text-ink-soft">
          Length, language and color of every film selected for the {scope} editions of{" "}
          {festivalsSentence(edition)}, measured film by film.
        </p>
        {hero && (
          <figure className="mt-10">
            <PaletteBar palette={hero.palette} className="h-24 sm:h-32" />
            <figcaption className="mt-2 text-sm text-ink-soft">
              The palette of{" "}
              <Link href={`/film/${hero.id}`} className="text-ink underline underline-offset-4">
                {hero.title}
              </Link>
              , {prizeLabel(hero)}.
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
        <Section id="highlights" title="Highlights" intro={`What stands out in the ${scope} selections. Each finding links to the chart.`}>
          <InsightCards items={highlights(edition)} showLens />
        </Section>

        <Section
          id="color"
          kicker="Chapter 1"
          title="Color"
          intro={`Every film is measured from its still images: ${analysedIn(edition).length} of ${pool.length} have enough to be analysed. Three measures are worth knowing.`}
        >
          {analysedIn(edition).length >= 5 ? (
            <>
              <HowToRead example={example} edition={edition} />
              <div className="mt-4">
                <ColorFamilies parts={colorFamilies(edition).parts} />
              </div>
              <div className="mt-4">
                <InsightCards items={colorFindings} />
              </div>
            </>
          ) : (
            <p className="text-ink-soft">Palettes for {scope} are still being computed. Meanwhile, films can be found with search.</p>
          )}
        </Section>

        <Section
          id="length"
          kicker="Chapter 2"
          title="Length"
          intro={`How long the films run, festival by festival. Each dot is a film; the dashed line marks two hours. ${length.long} of ${length.all.length} films (median ${hm(length.median)}) last ${LONG / 60} hours or more.`}
        >
          <LengthChart rows={lengthRows} />
          <div className="mt-4">
            <InsightCards items={lengthInsights(edition)} />
          </div>
        </Section>

        <Section
          id="language"
          kicker="Chapter 3"
          title="Language"
          intro={`The original language of each film, from TMDB: ${lang.languages.length} languages across ${lang.total} films. Does each festival favor its own language, English, or neither?`}
        >
          <LanguageChart rows={lang.rows.filter((r) => r.total > 0)} />
          <div className="mt-4">
            <InsightCards items={languageInsights(edition)} />
          </div>
        </Section>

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
