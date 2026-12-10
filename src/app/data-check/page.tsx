import type { Metadata } from "next";
import { FilmStrip } from "@/components/FilmStrip";
import { films } from "@/lib/data";
import { SEGMENT_COUNT } from "@/types/film";

export const metadata: Metadata = {
  title: "Data check · Cine Data Lab",
  robots: { index: false },
};

// Internal page to validate that the dataset loads and looks sane.
export default function DataCheckPage() {
  const festivals = [...new Set(films.map((f) => f.festival))];
  const winners = films.filter((f) => f.winner).length;
  const badSegments = films.filter((f) => f.segments.length !== SEGMENT_COUNT).length;

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-medium tracking-tight">Data check</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        {films.length} films from {festivals.length} festivals ({festivals.join(", ")}),{" "}
        {winners} main-prize winners.{" "}
        {badSegments === 0
          ? `Every film has ${SEGMENT_COUNT} segments.`
          : `${badSegments} films have the wrong number of segments.`}
      </p>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
          <thead className="border-b border-rule text-ink-soft">
            <tr>
              <th className="py-2 pr-4 font-medium">Film</th>
              <th className="py-2 pr-4 font-medium">Festival</th>
              <th className="py-2 pr-4 font-medium">Country</th>
              <th className="py-2 pr-4 text-right font-medium">Min</th>
              <th className="py-2 pr-4 text-right font-medium">Bright.</th>
              <th className="py-2 pr-4 text-right font-medium">Sat.</th>
              <th className="py-2 pr-4 text-right font-medium">Color var.</th>
              <th className="py-2 pr-4 text-right font-medium">ASL (s)</th>
              <th className="py-2 font-medium">Strip</th>
            </tr>
          </thead>
          <tbody>
            {films.map((f) => (
              <tr key={f.id} className="border-b border-rule/60">
                <td className="py-2 pr-4">
                  <span className="font-medium">{f.title}</span>
                  {f.winner && <span className="ml-2 text-ink-soft">(winner)</span>}
                  <br />
                  <span className="text-ink-soft">
                    {f.director} · {f.format}
                  </span>
                </td>
                <td className="py-2 pr-4">{f.festival}</td>
                <td className="py-2 pr-4">{f.country}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.runtimeMin}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.avgBrightness}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.avgSaturation}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.colorVariation}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.asl ?? "—"}</td>
                <td className="w-48 py-2">
                  <FilmStrip segments={f.segments} className="h-6" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
