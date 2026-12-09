import * as React from "react";
import { Link, useLocation } from "@tanstack/react-router";

import { ThemeToggle } from "@/components/theme-toggle";

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const onOverview = pathname === "/";

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to the writeup
      </a>
      <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-md">
        <div className="container flex h-16 items-center justify-between gap-4">
          <Link to="/" className="group flex items-baseline gap-2">
            <span
              aria-hidden
              className="inline-block h-2.5 w-2.5 translate-y-[-1px] rounded-full border-2 border-primary"
            />
            <span className="display text-[1.375rem] leading-none text-foreground">
              Halo writeups
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            {onOverview ? null : (
              <Link
                to="/"
                className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                All writeups
              </Link>
            )}
            <ThemeToggle />
          </nav>
        </div>
        <div className="container">
          <div className="h-px bg-border" />
        </div>
      </header>

      <main id="main" className="container flex-1 pb-28 pt-12 md:pt-20">
        {children}
      </main>

      <footer>
        <div className="container">
          <div className="h-px bg-border" />
          <div className="flex flex-col gap-3 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="display text-base text-foreground">Halo writeups</span>
              <span className="mx-2" aria-hidden>
                ·
              </span>
              Our entries in White Circle's Halo competition.
            </p>
            <p>
              By @pavanmanishd. Measured with{" "}
              <a
                className="underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
                href="https://github.com/whitecircle/halo"
              >
                Halo
              </a>
              .
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
