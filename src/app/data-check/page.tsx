import type { Metadata } from "next";
import { PaletteBar } from "@/components/PaletteBar";
import { films } from "@/lib/data";

export const metadata: Metadata = {
  title: "Data check · filmlab",
  robots: { index: false },
};

// Internal page to validate that the dataset loads and looks sane.
export default function DataCheckPage() {
  const by = (lvl: string) => films.filter((f) => f.dataLevel === lvl).length;
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-medium tracking-tight">Data check</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        {films.length} films · fingerprint {by("fingerprint")} · palette {by("palette")} · insufficient{" "}
        {by("insufficient")} · {films.filter((f) => f.winner).length} winners.
      </p>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
          <thead className="border-b border-rule text-ink-soft">
            <tr>
              <th className="py-2 pr-4 font-medium">Film</th>
              <th className="py-2 pr-4 font-medium">Festival</th>
              <th className="py-2 pr-4 font-medium">Level</th>
              <th className="py-2 pr-4 text-right font-medium">Images</th>
              <th className="py-2 pr-4 text-right font-medium">Min</th>
              <th className="py-2 pr-4 text-right font-medium">Bright.</th>
              <th className="py-2 pr-4 text-right font-medium">Sat.</th>
              <th className="py-2 font-medium">Palette</th>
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
                    {f.director} · {f.country} · {f.format}
                  </span>
                </td>
                <td className="py-2 pr-4">{f.festival}</td>
                <td className="py-2 pr-4">{f.dataLevel}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.paletteSource?.images ?? 0}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.runtimeMin ?? "—"}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.avgBrightness ?? "—"}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{f.avgSaturation ?? "—"}</td>
                <td className="w-48 py-2">
                  <PaletteBar palette={f.palette} className="h-6" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
