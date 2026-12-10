import type { PaletteColor } from "@/types/film";

// A film's palette: up to 5 characteristic colors, widths proportional to their presence.
export function PaletteBar({ palette, className = "" }: { palette: PaletteColor[]; className?: string }) {
  if (palette.length === 0) return null;
  const total = palette.reduce((n, c) => n + c.share, 0) || 1;
  return (
    <div aria-hidden="true" className={`flex overflow-hidden rounded-sm ${className}`}>
      {palette.map((c) => (
        <div key={c.hex} className="h-full" style={{ flex: c.share / total, backgroundColor: c.hex }} />
      ))}
    </div>
  );
}
