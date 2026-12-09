import * as React from "react";

import { cn } from "@/lib/utils";

export function Section({
  id,
  title,
  eyebrow,
  aside,
  children,
  className,
}: {
  id?: string;
  title: string;
  eyebrow?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("border-t border-border pt-8", className)}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div>
          {eyebrow ? (
            <p className="mb-1 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="text-lg font-semibold tracking-tight md:text-xl">{title}</h2>
        </div>
        {aside ? <div className="text-xs text-muted-foreground">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("prose-block max-w-[68ch] space-y-3", className)}>{children}</div>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="max-w-[68ch] space-y-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
      {items.map((item) => (
        <li key={item} className="relative pl-4">
          <span aria-hidden className="absolute left-0 top-[0.6em] h-1 w-1 rounded-full bg-primary" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function KeyValueGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5 border-t border-border pt-2">
          <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
            {item.label}
          </dt>
          <dd className="text-sm">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
