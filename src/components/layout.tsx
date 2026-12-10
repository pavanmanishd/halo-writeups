import * as React from "react";
import { Link, useLocation } from "@tanstack/react-router";

import { ThemeToggle } from "@/components/theme-toggle";

export function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const home = pathname === "/";

  return (
    <div className="page">
      <a href="#main" className="skip">
        Skip to the writeup
      </a>
      <header className="top col">
        <Link to="/" className="mark" aria-label="All writeups">
          pm.
        </Link>
        <nav aria-label="Site">
          <Link to="/" aria-current={home ? undefined : "page"}>
            Writeups
          </Link>
          <a href="https://pavanmanishd.github.io/">About</a>
          <ThemeToggle />
        </nav>
      </header>

      <main id="main">{children}</main>

      <footer className="foot col">
        <span>Pavan Manish</span>
        <span>
          Halo writeups, measured with <a href="https://github.com/whitecircle/halo">Halo</a>
        </span>
      </footer>
    </div>
  );
}
