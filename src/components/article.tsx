import * as React from "react";
import { Link } from "@tanstack/react-router";

import { ftCards, optCards } from "@/data/entries";
import type { EntryCard } from "@/data/types";
import { cn } from "@/lib/utils";

/** Shared context so Layout can host the amber progress bar inside the sticky header without duplication. */
export const LayoutProgressContext = React.createContext(false);

const orderedCards: EntryCard[] = [...optCards, ...ftCards];

/** Two-column Previous / Next track navigation cards plus a link back to all writeups. */
export function ArticleFoot({
  slug,
  prev: prevProp,
  next: nextProp,
}: {
  slug: string;
  prev?: EntryCard | null | undefined;
  next?: EntryCard | null | undefined;
}) {
  const index = orderedCards.findIndex((card) => card.slug === slug);
  const count = orderedCards.length;
  const resolvedPrev =
    prevProp !== undefined
      ? prevProp
      : index >= 0 && count > 1
        ? orderedCards[(index - 1 + count) % count]
        : null;
  const resolvedNext =
    nextProp !== undefined
      ? nextProp
      : index >= 0 && count > 1
        ? orderedCards[(index + 1) % count]
        : null;

  return (
    <footer className="article-foot">
      {resolvedPrev || resolvedNext ? (
        <div className="foot-grid">
          {resolvedPrev && resolvedPrev.slug !== slug ? (
            <Link to="/$slug" params={{ slug: resolvedPrev.slug }} className="foot-card">
              <span className="foot-card-top">
                <span>← Previous</span>
                <span className="foot-card-metric">{resolvedPrev.headline}</span>
              </span>
              <b>{resolvedPrev.name}</b>
              <span className="what">{resolvedPrev.what}</span>
            </Link>
          ) : (
            <div />
          )}
          {resolvedNext && resolvedNext.slug !== slug ? (
            <Link to="/$slug" params={{ slug: resolvedNext.slug }} className="foot-card is-next">
              <span className="foot-card-top">
                <span>Next →</span>
                <span className="foot-card-metric">{resolvedNext.headline}</span>
              </span>
              <b>{resolvedNext.name}</b>
              <span className="what">{resolvedNext.what}</span>
            </Link>
          ) : (
            <div />
          )}
        </div>
      ) : null}
      <Link to="/" className="all">
        ← All {orderedCards.length} writeups
      </Link>
    </footer>
  );
}

/** Deterministic scroll-driven reading progress bar (works identically in Chrome, Safari and Firefox). */
export function ReadProgressBar() {
  const barRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = barRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / scrollable));
      el.style.transform = `scaleX(${pct.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("toggle", onScroll, true);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("toggle", onScroll, true);
    };
  }, []);

  return <div ref={barRef} className="read-progress" aria-hidden="true" />;
}

/** Mounted by article pages; defers to Layout's header-pinned progress bar when inside Layout. */
export function ReadProgress() {
  const hostedByLayout = React.useContext(LayoutProgressContext);
  if (hostedByLayout) return null;
  return <ReadProgressBar />;
}

/**
 * Sticky left-margin contents rail on wide screens.
 * Uses a deterministic scroll-position spy (rather than fragile h2 IntersectionObserver)
 * and checks actual bounding-box intersection against every `.wide` figure or expanded
 * `<Details wide>` so wide blocks never physically overlap or slice rail items.
 */
export function ContentsRail({ items }: { items: { id: string; label: string }[] }) {
  const railRef = React.useRef<HTMLElement>(null);
  const [active, setActive] = React.useState(items[0]?.id ?? "");
  const [covered, setCovered] = React.useState(false);

  React.useEffect(() => {
    if (!items.length) return;
    setActive(items[0]?.id ?? "");

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const atBottom =
        window.innerHeight + window.scrollY >= doc.scrollHeight - 40 &&
        doc.scrollHeight > window.innerHeight;

      if (atBottom) {
        setActive(items[items.length - 1]?.id ?? "");
      } else {
        const offset = 140;
        let current = items[0]?.id ?? "";
        for (const item of items) {
          const el = document.getElementById(item.id);
          if (!el) continue;
          if (el.getBoundingClientRect().top <= offset) {
            current = item.id;
          } else {
            break;
          }
        }
        setActive(current);
      }

      const railEl = railRef.current;
      if (!railEl) {
        setCovered(false);
        return;
      }
      const railRect = railEl.getBoundingClientRect();
      if (railRect.width === 0 || railRect.height === 0) {
        setCovered(false);
        return;
      }

      let hit = false;
      const wideBlocks = document.querySelectorAll<HTMLElement>(
        ".article .fig.wide, .article .data.wide[open], .article .wide:not(.data)",
      );
      for (const el of wideBlocks) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const overlapsY = r.top < railRect.bottom + 20 && r.bottom > railRect.top - 20;
        const overlapsX = r.left < railRect.right + 16 && r.right > railRect.left - 16;
        if (overlapsY && overlapsX) {
          hit = true;
          break;
        }
      }
      setCovered(hit);
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    const settleTimer = window.setTimeout(update, 160);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    document.addEventListener("toggle", schedule, true);

    return () => {
      window.clearTimeout(settleTimer);
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("toggle", schedule, true);
    };
  }, [items]);

  return (
    <nav ref={railRef} aria-label="Contents" className={cn("rail", covered && "is-covered")}>
      <p className="rail-title">Contents</p>
      <ol>
        {items.map((item, i) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              onClick={() => setActive(item.id)}
            >
              <span className="rail-n">{i + 1}</span>
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The same contents as a compact box at the top of the column for narrower screens. */
export function Toc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Contents" className="toc">
      <p className="toc-title">Contents</p>
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`}>{item.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
