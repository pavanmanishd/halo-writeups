import * as React from "react";

import { cn } from "@/lib/utils";

export function Section({
  id,
  title,
  eyebrow,
  aside,
  lead,
  children,
  className,
}: {
  id?: string;
  title: string;
  eyebrow?: string;
  aside?: React.ReactNode;
  lead?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-24 space-y-6", className)}>
      <header className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <div className="space-y-1.5">
            {eyebrow ? <p className="kicker">{eyebrow}</p> : null}
            <h2 className="display text-[1.75rem] leading-tight md:text-[2rem]">{title}</h2>
          </div>
          {aside ? <div className="text-sm text-muted-foreground">{aside}</div> : null}
        </div>
        {lead ? <p className="reading max-w-[66ch]">{lead}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("prose-block max-w-[66ch] space-y-4", className)}>{children}</div>;
}

export function BulletList({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("reading max-w-[66ch] space-y-3", className)}>
      {items.map((item) => (
        <li key={item} className="relative pl-6">
          <span
            aria-hidden
            className="absolute left-1 top-[0.72em] h-1.5 w-1.5 rounded-full bg-primary/60"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function KeyValueGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-1 border-t border-border pt-3">
          <dt className="kicker">{item.label}</dt>
          <dd className="text-[0.9375rem] leading-relaxed text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A soft aside that explains something in plain words. */
export function Callout({
  title,
  tone = "accent",
  children,
  className,
}: {
  title?: string;
  tone?: "accent" | "note" | "good";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    accent: "bg-accent-soft",
    note: "bg-note",
    good: "bg-good",
  } as const;
  const titleTones = {
    accent: "text-primary",
    note: "text-note-foreground",
    good: "text-good-foreground",
  } as const;
  return (
    <aside className={cn("rounded-2xl px-6 py-5 sm:px-7 sm:py-6", tones[tone], className)}>
      {title ? <p className={cn("mb-2 text-sm font-semibold", titleTones[tone])}>{title}</p> : null}
      <div className="text-[0.9875rem] leading-[1.75] text-prose">{children}</div>
    </aside>
  );
}
