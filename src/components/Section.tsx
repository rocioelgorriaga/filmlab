import type { ReactNode } from "react";

// Shared heading block so every home section reads the same way: title, one-line purpose, content.
export function Section({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mx-auto w-full max-w-5xl scroll-mt-6 px-6 pt-14">
      <h2 id={`${id}-title`} className="font-display text-3xl font-medium tracking-tight">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-2xl text-ink-soft">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
