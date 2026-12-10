import * as React from "react";

import { cn } from "@/lib/utils";

/** A numbered section heading in the reading column, with an optional lead paragraph. */
export function SectionHead({
  n,
  id,
  title,
  lead,
}: {
  n?: number | undefined;
  id: string;
  title: string;
  lead?: string | undefined;
}) {
  return (
    <>
      <h2 id={id}>
        {n !== undefined ? <span className="n">{n}</span> : null}
        {title}
      </h2>
      {lead ? <p>{lead}</p> : null}
    </>
  );
}

export function BulletList({
  items,
  className,
  ordered = false,
}: {
  items: string[];
  className?: string;
  ordered?: boolean;
}) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={cn("list-prose", className)}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </List>
  );
}

/** Label and value pairs, set as a two-column table. */
export function KeyValueGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <table className="mb-8">
      <tbody>
        {items.map((item) => (
          <tr key={item.label}>
            <th scope="row" className="w-[11rem] pr-4 align-top font-medium">
              {item.label}
            </th>
            <td>{item.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A slab box with a small bold label, for a note the reader should not skip. */
export function Callout({
  title,
  children,
  className,
}: {
  title?: string;
  tone?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <aside className={cn("callout", className)}>
      {title ? <span className="label">{title}</span> : null}
      {children}
    </aside>
  );
}

/** A quieter note between two rules. */
export function Aside({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <aside className="aside">
      {title ? <span className="label">{title}</span> : null}
      {children}
    </aside>
  );
}

/** A collapsed block of supporting data. */
export function Details({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className="data">
      <summary>{summary}</summary>
      <div className="data-body">{children}</div>
    </details>
  );
}
