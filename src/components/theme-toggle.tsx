import * as React from "react";

/** Toggle between light and dark themes with the circular View Transition reveal from pavanmanishd.github.io. */
export function toggleTheme(anchor?: HTMLElement | null) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const next = root.classList.contains("dark") ? "light" : "dark";
  const apply = () => {
    root.classList.toggle("dark", next === "dark");
    root.dataset["theme"] = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage can be blocked; the class is what matters */
    }
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };
  if (!doc.startViewTransition || reduce || !anchor) {
    apply();
    return;
  }
  const r = anchor.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  doc.startViewTransition(apply).ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      {
        duration: 420,
        easing: "cubic-bezier(.4,0,.2,1)",
        pseudoElement: "::view-transition-new(root)",
      },
    );
  });
}

/** Switches the theme; the new one opens as a circle from the button where the browser can. */
export function ThemeToggle() {
  const ref = React.useRef<HTMLButtonElement>(null);

  return (
    <button
      ref={ref}
      className="toggle"
      type="button"
      aria-label="Switch theme"
      title="Switch light / dark theme"
      onClick={() => toggleTheme(ref.current)}
    >
      <svg className="moon dark:hidden" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
      <svg className="sun hidden dark:block" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
    </button>
  );
}
