import * as React from "react";
import { Link, useRouterState } from "@tanstack/react-router";

import { ArticleFoot, LayoutProgressContext, ReadProgressBar } from "@/components/article";
import { CommandPalette, CommandPaletteTrigger } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import type { EntryCard } from "@/data/types";

export function Layout({
  children,
  prev,
  next,
}: {
  children: React.ReactNode;
  prev?: EntryCard | null | undefined;
  next?: EntryCard | null | undefined;
}) {
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isArticle = pathname !== "/" && pathname !== "";
  const slug = pathname.replace(/^\//, "").replace(/\.html$/, "");

  return (
    <LayoutProgressContext.Provider value={isArticle}>
      <div className="page">
        <a href="#main" className="skip">
          Skip to the writeup
        </a>
        <div className="top-wrap">
          <header className="top col">
            <Link to="/" className="brand">
              <span className="brand-dot" aria-hidden="true" />
              Halo writeups
            </Link>
            <nav aria-label="Writeups">
              <Link to="/" hash="optimization" activeOptions={{ includeHash: true }}>
                Optimization
              </Link>
              <Link to="/" hash="post-training" activeOptions={{ includeHash: true }}>
                Post-training
              </Link>
              <CommandPaletteTrigger onClick={() => setPaletteOpen(true)} />
              <ThemeToggle />
            </nav>
          </header>
          {isArticle ? <ReadProgressBar /> : null}
        </div>

        <main id="main">
          {children}
          {(prev !== undefined || next !== undefined) && isArticle ? (
            <div className="col">
              <ArticleFoot slug={slug} prev={prev} next={next} />
            </div>
          ) : null}
        </main>

        <footer className="foot col">
          <span>Halo writeups · Team lead: @pavanmanishd</span>
          <span className="foot-links">
            <a
              href="https://github.com/pavanmanishd/halo-writeups"
              target="_blank"
              rel="noreferrer"
            >
              Built with Lovable · Open source on GitHub
            </a>
            <span aria-hidden="true">·</span>
            <a href="https://github.com/whitecircle/halo" target="_blank" rel="noreferrer">
              Halo on GitHub
            </a>
          </span>
        </footer>

        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </LayoutProgressContext.Provider>
  );
}
