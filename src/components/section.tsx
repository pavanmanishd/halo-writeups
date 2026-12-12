import * as React from "react";

import { detectNumericColumns, renderInlineCode } from "@/lib/format";
import { cn } from "@/lib/utils";

function SectionPermalink({ id, title }: { id: string; title: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyLink() {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    window.history.replaceState(null, "", `#${id}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className="section-anchor"
      data-copied={copied ? "true" : undefined}
      onClick={copyLink}
      aria-label={`Copy link to section ${title}`}
      title={copied ? "Link copied" : "Copy section link"}
    >
      {copied ? "Copied" : "#"}
    </button>
  );
}

/** A numbered section heading in the reading column, with a hover permalink and optional lead paragraph. */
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
        <SectionPermalink id={id} title={title} />
      </h2>
      {lead ? <p>{renderInlineCode(lead)}</p> : null}
    </>
  );
}

/** Paragraph helper that safely formats inline `code` spans. */
export function Prose({
  children,
  className,
}: {
  children: string | string[];
  className?: string | undefined;
}) {
  const items = Array.isArray(children) ? children : [children];
  return (
    <>
      {items.map((text, index) => (
        <p key={`${index}-${text.slice(0, 32)}`} className={className}>
          {renderInlineCode(text)}
        </p>
      ))}
    </>
  );
}

export function BulletList({
  items,
  className,
  ordered = false,
}: {
  items: string[];
  className?: string | undefined;
  ordered?: boolean | undefined;
}) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className={cn("list-prose", className)}>
      {items.map((item) => (
        <li key={item}>{renderInlineCode(item)}</li>
      ))}
    </List>
  );
}

/** Label and value pairs, set as a clean two-column table. */
export function KeyValueGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="scroll-x mb-8">
      <table>
        <tbody>
          {items.map((item) => (
            <tr key={item.label}>
              <th scope="row" className="w-[11rem] pr-4 align-top font-medium text-foreground">
                {item.label}
              </th>
              <td className="whitespace-normal">{renderInlineCode(item.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A slab box with a small bold label, for a note the reader should not skip. */
export function Callout({
  title,
  children,
  className,
}: {
  title?: string | undefined;
  tone?: string | undefined;
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <aside className={cn("callout", className)}>
      {title ? <span className="label">{title}</span> : null}
      {typeof children === "string" ? <p>{renderInlineCode(children)}</p> : children}
    </aside>
  );
}

/** A quieter note between two rules. */
export function Aside({
  title,
  children,
}: {
  title?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <aside className="aside">
      {title ? <span className="label">{title}</span> : null}
      {typeof children === "string" ? <p>{renderInlineCode(children)}</p> : children}
    </aside>
  );
}

/**
 * A collapsed block of supporting data.
 * Defaults `wide = true` so expanded multi-column benchmark tables break out to
 * `58rem` on desktop and never clip their rightmost columns.
 */
export function Details({
  summary,
  children,
  wide = true,
  defaultOpen,
  className,
}: {
  summary: string;
  children: React.ReactNode;
  wide?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <details className={cn("data", wide && "wide", className)} open={defaultOpen}>
      <summary>{renderInlineCode(summary)}</summary>
      <div className="data-body">{children}</div>
    </details>
  );
}

function splitBeforeAfter(value: string): [string, string] | null {
  const parts = value.split(/\s*→\s*/);
  if (parts.length !== 2) return null;
  const before = parts[0]?.trim() ?? "";
  const after = parts[1]?.trim() ?? "";
  if (!before || !after) return null;
  return [before, after];
}

function deriveDeltaDetail(before: string, after: string): string | null {
  const pctRe = /^([-+−]?\d+(?:\.\d+)?)%$/;
  const bPct = before.match(pctRe);
  const aPct = after.match(pctRe);
  if (bPct?.[1] && aPct?.[1]) {
    const diff = Number(aPct[1].replace("−", "-")) - Number(bPct[1].replace("−", "-"));
    if (Number.isFinite(diff)) {
      const sign = diff >= 0 ? "+" : "−";
      return `${sign}${Math.abs(diff).toFixed(1)} pp vs base`;
    }
  }
  const numRe = /^([-+−]?\d+(?:\.\d+)?)$/;
  const bNum = before.match(numRe);
  const aNum = after.match(numRe);
  if (bNum?.[1] && aNum?.[1]) {
    const bVal = Number(bNum[1].replace("−", "-"));
    const aVal = Number(aNum[1].replace("−", "-"));
    if (Number.isFinite(bVal) && Number.isFinite(aVal)) {
      const diff = aVal - bVal;
      const dec = Math.min(
        3,
        Math.max((before.split(".")[1] ?? "").length, (after.split(".")[1] ?? "").length, 1),
      );
      const sign = diff >= 0 ? "+" : "−";
      return `${sign}${Math.abs(diff).toFixed(dec)} vs base`;
    }
  }
  return null;
}

export interface KpiItem {
  value: string;
  label: string;
  detail?: string | undefined;
  note?: string | undefined;
}

/**
 * Headline KPI strip.
 * Splits `before → after` values into a muted baseline line above a bold tabular hero figure
 * so 4-column strips never clip horizontally on desktop or mobile.
 */
export function KpiStrip({ items }: { items: KpiItem[] }) {
  return (
    <dl className={cn("stats", items.length === 3 && "is-3", items.length > 3 && "is-4")}>
      {items.map((item, index) => {
        const pair = splitBeforeAfter(item.value);
        const rawNote = item.detail ?? item.note;
        const resolvedDetail =
          pair && rawNote === "Base model, then after training."
            ? (deriveDeltaDetail(pair[0], pair[1]) ?? "Base → trained")
            : rawNote;

        return (
          <div key={item.label} className={cn("stat", index === 0 && "is-key")}>
            <dd className="stat-val">
              {pair ? (
                <>
                  <span className="stat-before">{pair[0]} →</span>
                  <b className="stat-after">{pair[1]}</b>
                </>
              ) : (
                <b className="stat-after">{item.value}</b>
              )}
            </dd>
            <dt className="k">{renderInlineCode(item.label)}</dt>
            {resolvedDetail ? <dd className="d">{renderInlineCode(resolvedDetail)}</dd> : null}
          </div>
        );
      })}
    </dl>
  );
}

/**
 * Auto-aligned editorial data table.
 * Automatically distinguishes numeric columns (`text-right num whitespace-nowrap`) from
 * prose columns (`text-left whitespace-normal`) so explanation tables wrap cleanly within
 * the reading column instead of overflowing horizontally.
 */
export function DataTable({
  columns,
  rows,
  caption,
  align,
  className,
}: {
  columns: string[];
  rows: { cells: (string | number)[]; ours?: boolean | undefined }[];
  caption?: string | undefined;
  align?: ("left" | "right" | "center")[] | undefined;
  className?: string | undefined;
}) {
  const numericCols = React.useMemo(() => detectNumericColumns(columns, rows), [columns, rows]);

  const colAlign = (index: number): "left" | "right" | "center" => {
    const explicit = align?.[index];
    if (explicit) return explicit;
    return numericCols[index] ? "right" : "left";
  };

  return (
    <div className={cn("mb-5", className)}>
      <div className="scroll-x mb-2">
        <table>
          <thead>
            <tr>
              {columns.map((column, index) => {
                const a = colAlign(index);
                return (
                  <th
                    key={column}
                    className={cn(a === "right" && "text-right", a === "center" && "text-center")}
                  >
                    {column}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                key={`${rowIndex}-${row.cells.join("|")}`}
                data-ours={row.ours ? "true" : undefined}
                className={cn(row.ours && "bg-yellow-dim")}
              >
                {row.cells.map((cell, index) => {
                  const a = colAlign(index);
                  const isNumeric = a === "right";
                  return (
                    <td
                      key={`${rowIndex}-${index}`}
                      className={cn(
                        isNumeric
                          ? "num whitespace-nowrap text-right"
                          : index === 0
                            ? String(cell).length > 28
                              ? "max-w-[14rem] whitespace-normal font-medium text-foreground"
                              : "whitespace-nowrap font-medium text-foreground"
                            : "min-w-[11rem] whitespace-normal text-left",
                        a === "center" && "text-center",
                        row.ours && "font-semibold text-foreground",
                      )}
                    >
                      {typeof cell === "string" ? renderInlineCode(cell) : cell}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption ? (
        <p className="text-[13.5px] leading-[1.55] text-muted-foreground">
          {renderInlineCode(caption)}
        </p>
      ) : null}
    </div>
  );
}
