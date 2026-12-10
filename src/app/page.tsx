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
import { films } from "@/lib/data";
import { analysed, colorFamilies, heroFilm, insights, keyNumbers } from "@/lib/insights";

// Home: a narrative scroll (hero → how to read → findings → explore → festivals → awards → game → all palettes),
// inspired by editorial data pieces: explain first, then let people explore.
export default function Home() {
  const hero = heroFilm();
  const example = films.find((f) => f.id === "cannes-2025-the-secret-agent" && f.palette.length) ?? hero;
  const guessable = analysed.map(({ id, title, director, festival, palette }) => ({ id, title, director, festival, palette }));

  return (
    <>
      <SiteHeader />

      <div className="mx-auto w-full max-w-5xl px-6 pt-6 pb-10 sm:pt-10">
        <h1 className="font-display max-w-2xl text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
          Explore cinema by its visual structure.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-ink-soft">
          The colors and light of the 2025 official competitions of Cannes, Venice, the Berlinale, San Sebastián and
          Locarno, measured film by film.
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
          {keyNumbers().map((k) => (
            <div key={k.label}>
              <dt className="text-sm text-ink-soft">{k.label}</dt>
              <dd className="font-display text-4xl text-ink tabular-nums">{k.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <SectionNav />

      <main className="flex-1">
        <HowToRead example={example} />
        <DataInsights items={insights()} families={colorFamilies().parts} />
        <Suspense fallback={<div className="mx-auto h-[600px] w-full max-w-5xl px-6" aria-hidden="true" />}>
          <Explorer />
        </Suspense>
        <FestivalCompare />
        <Awards />
        <GuessTheFilm films={guessable} />
        <PaletteWall />
      </main>

      <SiteFooter />
    </>
  );
}
