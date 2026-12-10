"use client";

import Link from "next/link";
import { useState } from "react";
import type { PaletteColor } from "@/types/film";
import { PaletteBar } from "./PaletteBar";
import { Section } from "./Section";

export interface GuessFilm {
  id: string;
  title: string;
  director: string;
  festival: string;
  palette: PaletteColor[];
}

interface Round {
  answer: GuessFilm;
  options: GuessFilm[];
  picked: string | null;
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// "Can you guess the film from its palette?" — a quick, replayable way into the data.
export function GuessTheFilm({ films, scope }: { films: GuessFilm[]; scope: string }) {
  const [round, setRound] = useState<Round | null>(null);
  const [score, setScore] = useState({ right: 0, played: 0 });

  function next() {
    const [answer, ...rest] = shuffle(films);
    setRound({ answer, options: shuffle([answer, ...rest.slice(0, 3)]), picked: null });
  }

  function pick(id: string) {
    if (!round || round.picked) return;
    setRound({ ...round, picked: id });
    setScore((s) => ({ right: s.right + (id === round.answer.id ? 1 : 0), played: s.played + 1 }));
  }

  return (
    <Section id="guess" title="Guess the film" intro={`One palette, four titles. How well do you know the ${scope} competitions?`}>
      <div className="rounded-md bg-white p-5 sm:p-6">
        {!round ? (
          <button type="button" onClick={next} className="rounded-md bg-ink px-5 py-2.5 text-sm text-paper hover:opacity-90">
            Start
          </button>
        ) : (
          <>
            <PaletteBar palette={round.answer.palette} className="h-24 sm:h-32" />
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {round.options.map((o) => {
                const state =
                  round.picked === null ? "idle" : o.id === round.answer.id ? "right" : o.id === round.picked ? "wrong" : "idle";
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => pick(o.id)}
                      disabled={round.picked !== null}
                      className={`w-full rounded-md border px-4 py-3 text-left text-sm ${
                        state === "right"
                          ? "border-ink bg-ink text-paper"
                          : state === "wrong"
                            ? "border-rule bg-paper text-ink-soft line-through"
                            : "border-rule bg-white text-ink hover:border-ink-soft"
                      }`}
                    >
                      <span className="block font-medium">{o.title}</span>
                      <span className={`block text-xs ${state === "right" ? "text-paper/80" : "text-ink-soft"}`}>
                        {o.director}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm" aria-live="polite">
              <span className="text-ink-soft">
                {round.picked === null
                  ? "Pick a title."
                  : round.picked === round.answer.id
                    ? "Right."
                    : `It was ${round.answer.title} (${round.answer.festival}).`}{" "}
                Score {score.right}/{score.played}
              </span>
              {round.picked !== null && (
                <span className="flex items-center gap-4">
                  <Link href={`/film/${round.answer.id}`} className="underline underline-offset-4 hover:opacity-80">
                    Open {round.answer.title}
                  </Link>
                  <button type="button" onClick={next} className="rounded-md bg-ink px-4 py-2 text-paper hover:opacity-90">
                    Next palette
                  </button>
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </Section>
  );
}
