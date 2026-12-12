import * as React from "react";
import { Link } from "@tanstack/react-router";

import { ThemeToggle } from "@/components/theme-toggle";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page">
      <a href="#main" className="skip">
        Skip to the writeup
      </a>
      <header className="top col">
        <Link to="/" className="brand">
          Halo writeups
        </Link>
        <nav aria-label="Writeups">
          <Link to="/" hash="optimization" activeOptions={{ includeHash: true }}>
            Optimization
          </Link>
          <Link to="/" hash="post-training" activeOptions={{ includeHash: true }}>
            Post-training
          </Link>
          <ThemeToggle />
        </nav>
      </header>

      <main id="main">{children}</main>

      <footer className="foot col">
        <span>Halo writeups · Team lead: @pavanmanishd</span>
        <a href="https://github.com/whitecircle/halo">Halo on GitHub</a>
      </footer>
    </div>
  );
}
