import * as React from "react";
import { Link, useLocation } from "@tanstack/react-router";

import { ThemeToggle } from "@/components/theme-toggle";

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const onOverview = pathname === "/";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="container flex h-14 items-center justify-between gap-4">
          <Link to="/" className="text-sm font-semibold tracking-tight hover:text-primary">
            Halo writeups
          </Link>
          <div className="flex items-center gap-1">
            {onOverview ? null : (
              <Link
                to="/"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                All entries
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="container flex-1 pb-24 pt-10 md:pt-14">
        {children}
      </main>

      <footer className="border-t border-border">
        <div className="container flex flex-col gap-2 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>White Circle Halo competition, optimization and post-training tracks.</p>
          <p>
            Team lead @pavanmanishd. Measured with{" "}
            <a
              className="underline underline-offset-4 hover:text-foreground"
              href="https://github.com/whitecircle/halo"
            >
              Halo
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  );
}
