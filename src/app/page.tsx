import { Suspense } from "react";
import Link from "next/link";
import { Explorer } from "@/components/Explorer";
import { FestivalCompare } from "@/components/FestivalCompare";
import { Findings } from "@/components/Findings";
import { PaletteBar } from "@/components/PaletteBar";
import { PaletteWall } from "@/components/PaletteWall";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Winners } from "@/components/Winners";
import { analysed, findings, heroFilm } from "@/lib/insights";

export default function Home() {
  const hero = heroFilm();
  return (
    <>
      <SiteHeader />

      <div className="mx-auto w-full max-w-5xl px-6 pt-6 pb-12 sm:pt-10">
        <h1 className="font-display max-w-2xl text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
          Explore cinema by its visual structure.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-ink-soft">
          The colors and light of {analysed.length} films from the 2025 official competitions of Cannes, Venice,
          the Berlinale, San Sebastián and Locarno.
        </p>
        {hero && (
          <figure className="mt-10">
            <PaletteBar palette={hero.palette} className="h-24 sm:h-32" />
            <figcaption className="mt-2 text-sm text-ink-soft">
              The palette of{" "}
              <Link href={`/film/${hero.id}`} className="text-ink underline underline-offset-4">
                {hero.title}
              </Link>
              , {hero.festival === "Cannes" ? "Palme d’Or" : "main prize"} {hero.edition}.
            </figcaption>
          </figure>
        )}
      </div>

      <main className="flex-1">
        <Findings items={findings()} />
        <Suspense fallback={<div className="mx-auto h-[600px] w-full max-w-5xl px-6" aria-hidden="true" />}>
          <Explorer />
        </Suspense>
        <div className="h-8" />
        <Winners />
        <FestivalCompare />
        <PaletteWall />
      </main>

      <SiteFooter />
    </>
  );
}
