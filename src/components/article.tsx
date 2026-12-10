import { Link } from "@tanstack/react-router";

import { entryCards } from "@/data/entries";

/** The next writeup in the list, a way back to all of them, and who wrote it. */
export function ArticleFoot({ slug }: { slug: string }) {
  const index = entryCards.findIndex((card) => card.slug === slug);
  const next = entryCards[(index + 1) % entryCards.length];
  return (
    <footer className="article-foot">
      {next && next.slug !== slug ? (
        <>
          <p className="label">Next writeup</p>
          <Link to="/$slug" params={{ slug: next.slug }} className="next">
            <b>{next.name}</b>
            <span className="what">
              {next.what}. {next.track === "optimization" ? "Row gain" : "Score after training"}{" "}
              {next.headline}.
            </span>
          </Link>
        </>
      ) : null}
      <Link to="/" className="all">
        ← All writeups
      </Link>
    </footer>
  );
}

export function ReadProgress() {
  return <div className="read-progress" aria-hidden="true" />;
}
