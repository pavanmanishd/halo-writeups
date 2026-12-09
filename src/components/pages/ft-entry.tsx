import { Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CommandList } from "@/components/code-block";
import { BulletList, KeyValueGrid, Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FtEntry } from "@/data/types";
import { cn } from "@/lib/utils";

function Headline({ entry }: { entry: FtEntry }) {
  const { before, after, metric } = entry.headline;
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
        {metric}
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
        <p className="num text-3xl font-medium leading-none text-muted-foreground line-through decoration-1">
          {before}
        </p>
        <span aria-hidden className="pb-1 text-2xl leading-none text-muted-foreground">
          →
        </span>
        <p className="num text-5xl font-semibold leading-none tracking-tight md:text-6xl">
          {after}
        </p>
      </div>
      {entry.secondary.length ? (
        <dl className="mt-5 grid gap-x-8 gap-y-3 border-t border-border pt-4 sm:grid-cols-2">
          {entry.secondary.map((item) => (
            <div key={item.label} className="flex flex-col gap-0.5">
              <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                {item.label}
              </dt>
              <dd className="num text-sm">
                <span className="text-muted-foreground">{item.base}</span>
                <span aria-hidden className="px-1.5 text-muted-foreground">
                  →
                </span>
                <span className="font-medium">{item.ours}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

function BucketChart({ entry }: { entry: FtEntry }) {
  const data = entry.buckets.rows.map((row) => ({
    label: row.label,
    base: row.base,
    ours: row.ours,
  }));

  return (
    <div>
      <div
        role="img"
        aria-label={`${entry.buckets.title}, base against this adapter.`}
        style={{ height: Math.max(180, data.length * 40 + 48) }}
        className="w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barGap={2}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis
              type="number"
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={168}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: 6,
                fontSize: 12,
              }}
              formatter={(value: number, name: string) => [
                `${value}${entry.buckets.unit === "%" ? "%" : ""}`,
                name === "base" ? "Base" : "Ours",
              ]}
            />
            <Bar dataKey="base" fill="var(--chart-2)" radius={[0, 2, 2, 0]} isAnimationActive={false} />
            <Bar dataKey="ours" fill="var(--chart-1)" radius={[0, 2, 2, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-chart-2" /> Base
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm bg-chart-1" /> Ours
        </span>
      </div>
    </div>
  );
}

function DataTable({
  columns,
  rows,
  caption,
}: {
  columns: string[];
  rows: { cells: (string | number)[]; ours?: boolean }[];
  caption?: string | undefined;
}) {
  return (
    <div className="space-y-2">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column, index) => (
              <TableHead key={column} className={index === 0 ? undefined : "text-right"}>
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.cells.join("|")} highlight={row.ours === true} className={cn(row.ours && "bg-secondary/50")}>
              {row.cells.map((cell, index) => (
                <TableCell
                  key={`${row.cells[0]}-${index}`}
                  className={cn(
                    index === 0 ? "whitespace-nowrap" : "num whitespace-nowrap text-right",
                    row.ours && index === 0 && "font-semibold",
                  )}
                >
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {caption ? (
        <p className="max-w-[70ch] text-xs leading-relaxed text-muted-foreground">{caption}</p>
      ) : null}
    </div>
  );
}

export function FtEntryPage({ entry }: { entry: FtEntry }) {
  return (
    <article className="animate-fade-in space-y-10">
      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          <span>Post-training</span>
          <span aria-hidden>·</span>
          <span className="font-mono normal-case tracking-normal">{entry.slug}</span>
        </div>
        <h1 className="max-w-[28ch] text-3xl font-semibold tracking-tight md:text-4xl">
          {entry.title}
        </h1>
        <p className="max-w-[64ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
          {entry.summary}
        </p>
        <dl className="grid gap-3 border-y border-border py-4 sm:grid-cols-3">
          <div className="flex flex-col gap-0.5">
            <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              Model
            </dt>
            <dd className="break-words text-sm">
              <a className="underline underline-offset-4 hover:text-primary" href={entry.model.href}>
                {entry.model.label}
              </a>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              Dataset
            </dt>
            <dd className="break-words text-sm">
              <a className="underline underline-offset-4 hover:text-primary" href={entry.dataset.href}>
                {entry.dataset.label}
              </a>
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              Base model
            </dt>
            <dd className="break-words font-mono text-[0.8125rem]">
              {entry.baseModel}
              {entry.baseModelRevision ? ` @ ${entry.baseModelRevision}` : ""}
            </dd>
          </div>
        </dl>
        <Headline entry={entry} />
      </header>

      <Section
        title={entry.buckets.title}
        eyebrow="By difficulty"
        aside={entry.buckets.unit === "%" ? "exact match, %" : "accuracy"}
      >
        <div className="space-y-3">
          <BucketChart entry={entry} />
          <p className="max-w-[70ch] text-xs leading-relaxed text-muted-foreground">
            {entry.buckets.caption}
          </p>
        </div>
      </Section>

      {entry.comparison ? (
        <Section title={entry.comparison.title} eyebrow="Reference points">
          <DataTable
            columns={entry.comparison.columns}
            rows={entry.comparison.rows}
            caption={entry.comparison.caption}
          />
        </Section>
      ) : null}

      {entry.generalCheck ? (
        <Section title={entry.generalCheck.title} eyebrow="Did the task cost anything else">
          <div className="max-w-[68ch] space-y-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Check</TableHead>
                  <TableHead>Covers</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="text-right">Ours</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="whitespace-nowrap font-medium">
                    30-prompt general check
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.generalCheck.items.join(", ")}
                  </TableCell>
                  <TableCell className="num whitespace-nowrap text-right text-muted-foreground">
                    {entry.generalCheck.before.toFixed(3)}
                  </TableCell>
                  <TableCell className="num whitespace-nowrap text-right font-medium">
                    {entry.generalCheck.after.toFixed(3)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {entry.generalCheck.caption}
            </p>
            {entry.generalCheck.note ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {entry.generalCheck.note}
              </p>
            ) : null}
          </div>
        </Section>
      ) : null}

      <Section title="Data" eyebrow="What was built and from what">
        <KeyValueGrid items={entry.data} />
      </Section>

      {entry.example ? (
        <Section title={entry.example.title} eyebrow="Example">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                {entry.example.inputLabel}
              </p>
              <pre className="overflow-x-auto rounded-md border border-border bg-secondary/60 p-4 font-mono text-[0.8125rem] leading-relaxed">
                <code>{entry.example.input}</code>
              </pre>
            </div>
            <div className="space-y-2">
              <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                {entry.example.outputLabel}
              </p>
              <pre className="overflow-x-auto rounded-md border border-border bg-secondary/60 p-4 font-mono text-[0.8125rem] leading-relaxed">
                <code>{entry.example.output}</code>
              </pre>
            </div>
          </div>
        </Section>
      ) : null}

      <Section title="Method" eyebrow="Training">
        <BulletList items={entry.method} />
      </Section>

      <Section title="Results" eyebrow="What the numbers say">
        <BulletList items={entry.results} />
      </Section>

      {entry.extraSections.map((section) => (
        <Section key={section.title} title={section.title} eyebrow="Detail">
          <div className="space-y-4">
            <div className="max-w-[68ch] space-y-3">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </div>
            {section.table ? (
              <DataTable
                columns={section.table.columns}
                rows={section.table.rows}
                caption={section.table.caption}
              />
            ) : null}
          </div>
        </Section>
      ))}

      <Section title="How to reproduce" eyebrow="Commands">
        <div className="max-w-[72ch] space-y-4">
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? (
            <p className="text-sm leading-relaxed text-muted-foreground">{entry.reproduceNote}</p>
          ) : null}
          <p className="pt-1">
            <Badge variant="outline">code: {entry.code}</Badge>
          </p>
        </div>
      </Section>

      <Section title="Platforms used" eyebrow="Hardware and spend">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Platform</TableHead>
              <TableHead>What ran there</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entry.platforms.map((platform) => (
              <TableRow key={platform.name}>
                <TableCell className="whitespace-nowrap align-top font-medium">
                  {platform.name}
                </TableCell>
                <TableCell className="text-muted-foreground">{platform.use}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="Third-party materials" eyebrow="Credit">
        <BulletList items={entry.thirdParty} />
      </Section>

      <Section title="Limits" eyebrow="Where this stops">
        <BulletList items={entry.limits} />
      </Section>

      <nav className="border-t border-border pt-6 text-sm">
        <Link to="/" className="underline underline-offset-4 hover:text-primary">
          All nine entries
        </Link>
      </nav>
    </article>
  );
}
