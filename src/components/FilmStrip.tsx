import type { Segment } from "@/types/film";

// Compact 48-segment color strip (the seed of the "Film Fingerprint", PRD 4.2).
export function FilmStrip({ segments, className = "" }: { segments: Segment[]; className?: string }) {
  return (
    <div aria-hidden="true" className={`flex overflow-hidden rounded-sm ${className}`}>
      {segments.map((s) => (
        <div key={s.index} className="h-full flex-1" style={{ backgroundColor: s.hex }} />
      ))}
    </div>
  );
}
