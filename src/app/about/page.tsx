import type { Metadata } from "next";
import { BackToExplorer } from "@/components/BackToExplorer";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { films, scopeLabel } from "@/lib/data";
import { festivalSentence, festivalsOf } from "@/lib/festivals";

export const metadata: Metadata = {
  title: "About the data · filmlab",
  description: "Where filmlab's data comes from, how each measure is computed and what it can't tell you.",
};

export default function AboutPage() {
  const plotted = films.filter((f) => f.dataLevel !== "insufficient").length;
  const fingerprints = films.filter((f) => f.dataLevel === "fingerprint").length;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 pb-16">
        <BackToExplorer />
        <h1 className="font-display mt-6 text-4xl font-medium tracking-tight">About the data</h1>
        <p className="mt-4 text-lg leading-8 text-ink-soft">
          filmlab covers the {films.length} films in the {scopeLabel(null)} official competitions of{" "}
          {festivalSentence(festivalsOf(films))}. Length, language and countries come from TMDB for every film;{" "}
          {plotted} also have enough images for their colors to be analysed. More festivals will be added.
        </p>

        <h2 className="font-display mt-10 text-2xl font-medium tracking-tight">Two levels of data</h2>
        <dl className="mt-4 space-y-5 leading-7">
          <div>
            <dt className="font-medium text-ink">Palette</dt>
            <dd className="text-ink-soft">
              Computed from 8 to 20 still images per film: official press stills or the text-free images listed on
              TMDB. It gives the film&rsquo;s characteristic colors, its average brightness and its saturation.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-ink">Fingerprint</dt>
            <dd className="text-ink-soft">
              Computed from the full film: its runtime split into 48 equal parts, with the color and brightness of
              each, plus the average shot length. It needs the complete film, so it is only available for{" "}
              {fingerprints === 0 ? "no films yet" : `${fingerprints} films`}.
            </dd>
          </div>
        </dl>

        <h2 className="font-display mt-10 text-2xl font-medium tracking-tight">How each measure works</h2>
        <dl className="mt-4 space-y-5 leading-7">
          <div>
            <dt className="font-medium text-ink">Characteristic colors</dt>
            <dd className="text-ink-soft">
              Pixels are grouped into colors the eye can tell apart. Each color is ranked by how much of the image it
              covers and how vivid it is, so a strong accent can beat a large neutral wall, but a small speck cannot.
              Deep shadows and black bars are left out.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-ink">Brightness (0–100)</dt>
            <dd className="text-ink-soft">Perceived lightness (CIE L*), averaged over every pixel.</dd>
          </div>
          <div>
            <dt className="font-medium text-ink">Saturation (0–100)</dt>
            <dd className="text-ink-soft">
              How vivid the colors are (CIE chroma). Black-and-white films score 0.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-ink">Average shot length</dt>
            <dd className="text-ink-soft">
              Runtime divided by the number of shots, detected automatically cut by cut. Full film only.
            </dd>
          </div>
        </dl>

        <h2 className="font-display mt-10 text-2xl font-medium tracking-tight">What it can&rsquo;t tell you</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-ink-soft">
          <li>
            Still images are chosen by distributors and contributors. A palette shows how a film is presented, which
            can differ from how it looks scene by scene.
          </li>
          <li>Colors depend on the copy: different releases and transfers can shift them slightly.</li>
          <li>Films with fewer than 8 images are listed in search but kept off the chart until more are available.</li>
        </ul>

        <h2 className="font-display mt-10 text-2xl font-medium tracking-tight">Sources</h2>
        <p className="mt-4 leading-7 text-ink-soft">
          Competition line-ups and awards from each festival&rsquo;s official site and press coverage. Metadata and images from TMDB.
          filmlab publishes only derived numbers and colors, never the images themselves.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
