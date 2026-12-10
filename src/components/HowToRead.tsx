import Link from "next/link";
import { scaleExamples, type Edition } from "@/lib/insights";
import type { Film } from "@/types/film";
import { PaletteBar } from "./PaletteBar";
import { Section } from "./Section";

// Didactic primer: the three measures, each shown on a scale with real films as anchors.
export function HowToRead({ example, edition }: { example?: Film; edition: Edition }) {
  const s = scaleExamples(edition);
  return (
    <Section
      id="how-to-read"
      title="How to read filmlab"
      intro="Every film is measured from its still images. Three things are worth knowing before you explore."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card n="Palette" body="Up to five colors that define the film’s look. Each counts by how much of the image it covers and how vivid it is, so a strong accent can beat a plain wall.">
          {example && (
            <>
              <PaletteBar palette={example.palette} className="h-10" />
              <p className="mt-2 text-xs text-ink-soft">
                <Link href={`/film/${example.id}`} className="underline underline-offset-2 hover:text-ink">
                  {example.title}
                </Link>
              </p>
            </>
          )}
        </Card>
        <Card n="Brightness" body="How light or dark the images are, from 0 (black) to 100 (white). Most films sit in the middle third.">
          <Scale
            gradient="linear-gradient(90deg,#111,#f4f4f4)"
            max={100}
            marks={[
              { film: s.darkest, value: s.darkest.avgBrightness! },
              { film: s.brightest, value: s.brightest.avgBrightness! },
            ]}
          />
        </Card>
        <Card n="Saturation" body="How intense the colors are, from 0 (black and white) upward. Festival films rarely pass 25.">
          <Scale
            gradient="linear-gradient(90deg,#8a8a8a,#b5651d)"
            max={30}
            marks={[
              { film: s.leastSaturated, value: s.leastSaturated.avgSaturation! },
              { film: s.mostSaturated, value: s.mostSaturated.avgSaturation! },
            ]}
          />
        </Card>
      </div>
    </Section>
  );
}

function Card({ n, body, children }: { n: string; body: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md bg-white p-5">
      <h3 className="font-medium text-ink">{n}</h3>
      <p className="mt-2 text-sm leading-6 text-ink-soft">{body}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Scale({ gradient, max, marks }: { gradient: string; max: number; marks: { film: Film; value: number }[] }) {
  return (
    <div>
      <div className="relative h-10 rounded-sm" style={{ background: gradient }}>
        {marks.map((m) => (
          <span
            key={m.film.id}
            className="absolute top-0 h-full w-0.5 bg-ink ring-1 ring-white"
            style={{ left: `${Math.min(100, (m.value / max) * 100)}%` }}
            aria-hidden="true"
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-ink-soft tabular-nums">
        <span>0</span>
        <span>{max}</span>
      </div>
      <ul className="mt-2 space-y-0.5 text-xs text-ink-soft">
        {marks.map((m) => (
          <li key={m.film.id}>
            <Link href={`/film/${m.film.id}`} className="underline underline-offset-2 hover:text-ink">
              {m.film.title}
            </Link>{" "}
            · {m.value}
          </li>
        ))}
      </ul>
    </div>
  );
}
