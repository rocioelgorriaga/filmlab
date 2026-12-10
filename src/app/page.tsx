import { Suspense } from "react";
import { Explorer } from "@/components/Explorer";

export default function Home() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <span className="font-display text-lg font-semibold tracking-tight">filmlab</span>
        <span className="text-sm text-ink-soft">Prototype in progress</span>
      </header>

      <div className="mx-auto w-full max-w-5xl px-6 pt-6 pb-10 sm:pt-10">
        <h1 className="font-display max-w-2xl text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
          Explore cinema by its visual structure.
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-ink-soft">
          Compare films by color, light and shot rhythm, starting with the official
          competitions of the world&rsquo;s top film festivals.
        </p>
      </div>

      <main className="flex-1">
        <Suspense fallback={<div className="mx-auto h-[600px] w-full max-w-5xl px-6" aria-hidden="true" />}>
          <Explorer />
        </Suspense>
      </main>

      <footer className="mx-auto w-full max-w-5xl border-t border-rule px-6 py-5 text-sm text-ink-soft">
        An interactive lab for comparing films by what you can see.
      </footer>
    </>
  );
}
