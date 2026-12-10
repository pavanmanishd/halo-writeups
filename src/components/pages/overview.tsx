import * as React from "react";
import { Link } from "@tanstack/react-router";

import { categoryLabel, entryCards, overview } from "@/data/entries";

/** One highlight per list slides to whichever row the cursor or focus is on. */
function useGlow() {
  const ref = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const glow = document.createElement("span");
    glow.className = "glow";
    glow.setAttribute("aria-hidden", "true");
    list.prepend(glow);
    const to = (a: HTMLElement) => {
      glow.style.transform = `translateY(${a.offsetTop}px)`;
      glow.style.height = `${a.offsetHeight}px`;
      glow.style.opacity = "1";
    };
    const links = [...list.querySelectorAll<HTMLElement>("a")];
    const handlers = links.map((a) => {
      const on = () => to(a);
      a.addEventListener("pointerenter", on);
      a.addEventListener("focus", on);
      return () => {
        a.removeEventListener("pointerenter", on);
        a.removeEventListener("focus", on);
      };
    });
    const hide = () => (glow.style.opacity = "0");
    list.addEventListener("pointerleave", hide);
    list.addEventListener("focusout", hide);
    return () => {
      for (const off of handlers) off();
      list.removeEventListener("pointerleave", hide);
      list.removeEventListener("focusout", hide);
      glow.remove();
    };
  }, []);
  return ref;
}

function EntryList({ cards }: { cards: typeof entryCards }) {
  const ref = useGlow();
  return (
    <ul className="list" ref={ref}>
      {cards.map((card) => (
        <li key={card.slug}>
          <Link to="/$slug" params={{ slug: card.slug }}>
            <span className="t">{card.name}</span>
            <span className="d">
              {card.what}
              <span className="sr-only">
                , {categoryLabel[card.category ?? ""] ?? card.category}
              </span>
            </span>
            <span className="y is-key">{card.headline}</span>
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OverviewPage() {
  const optimization = entryCards.filter((card) => card.track === "optimization");
  const postTraining = entryCards.filter((card) => card.track === "post-training");

  return (
    <div className="col home">
      <section className="intro enter" style={{ ["--i" as string]: 1 }}>
        <h1>{overview.title}</h1>
        <p className="role">White Circle's Halo competition, December 2026</p>
        <p>{overview.standfirst}</p>
      </section>

      <section id="optimization" className="enter" style={{ ["--i" as string]: 2 }}>
        <h2>Optimization</h2>
        <EntryList cards={optimization} />
        <p className="mt-3 text-[13px] text-muted-foreground">
          The number is the row gain: how many times faster than the base, over the whole reference
          workload.
        </p>
      </section>

      <section id="post-training" className="enter" style={{ ["--i" as string]: 3 }}>
        <h2>Post-training</h2>
        <EntryList cards={postTraining} />
        <p className="mt-3 text-[13px] text-muted-foreground">
          The number is the trained model's score on items it never saw in training.
        </p>
      </section>

      <section className="prose enter" style={{ ["--i" as string]: 4 }}>
        <h2>What these pages measure</h2>
        {overview.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph}</p>
        ))}
      </section>

      <section className="prose enter" style={{ ["--i" as string]: 5 }}>
        <h2>How to read the numbers</h2>
        <p>
          A speedup of 2.00x means the same work takes half the time. Each speedup compares our
          branch with the unchanged base code, run side by side in the same job. The row gain is the
          competition's score: the speedups at each measured point of a reference workload, combined
          with a geometric mean.
        </p>
        <p>
          On a post-training entry, a score such as 65.7% or 0.778 is the trained model's result on
          held-out items a program checks. Each page gives the base model's score beside it.
        </p>
      </section>

      <section className="enter" style={{ ["--i" as string]: 6 }}>
        <h2>Elsewhere</h2>
        <div className="links">
          <a className="inline" href="https://github.com/whitecircle/halo">
            Halo on GitHub
          </a>
          <a className="inline" href="https://pavanmanishd.github.io/">
            pavanmanishd.github.io
          </a>
          <a className="inline" href="https://github.com/pavanmanishd">
            GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
