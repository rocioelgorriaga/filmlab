const SEGMENTS = 48;

// Decorative "film print": 48 segments, one per timeline slice (see PRD 4.2).
// Deterministic colors so server and client always render the same strip.
function segmentColor(i: number) {
  const hue = 205 + 38 * Math.sin(i / 6) + i * 1.1;
  const light = 38 + 22 * Math.sin(i / 3.2 + 1);
  const sat = 42 + 18 * Math.cos(i / 4);
  return `hsl(${hue.toFixed(0)} ${sat.toFixed(0)}% ${light.toFixed(0)}%)`;
}

export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <span className="font-display text-lg font-semibold tracking-tight">
          Cine Data Lab
        </span>
        <span className="text-sm text-ink-soft">Prototype in progress</span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-16">
        <h1 className="font-display max-w-2xl text-4xl font-medium leading-[1.1] tracking-tight sm:text-6xl">
          Explore cinema by its visual structure.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">
          Compare films by color, light and shot rhythm, starting with the
          official competitions of the world&rsquo;s top film festivals.
        </p>

        <div
          aria-hidden="true"
          className="mt-14 flex h-24 w-full overflow-hidden rounded-sm sm:h-32"
        >
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <div
              key={i}
              className="h-full flex-1"
              style={{ backgroundColor: segmentColor(i) }}
            />
          ))}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl border-t border-rule px-6 py-5 text-sm text-ink-soft">
        An interactive lab for comparing films by what you can see.
      </footer>
    </>
  );
}
