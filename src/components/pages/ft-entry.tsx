import { Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CommandList } from "@/components/code-block";
import { BulletList, Callout, KeyValueGrid, Section } from "@/components/section";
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
    <div className="soft-panel px-6 py-7 sm:px-9 sm:py-9">
      <p className="kicker">{metric}</p>
      <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
        <div>
          <p className="text-xs text-muted-foreground">Base model</p>
          <p className="display num mt-1 text-[2.25rem] leading-none text-muted-foreground">
            {before}
          </p>
        </div>
        <span aria-hidden className="display pb-1 text-3xl leading-none text-muted-foreground">
          →
        </span>
        <div>
          <p className="text-xs text-primary">After training</p>
          <p className="display num mt-1 text-[3.5rem] leading-none text-primary md:text-[4.25rem]">
            {after}
          </p>
        </div>
      </div>
      {entry.secondary.length ? (
        <dl className="mt-8 grid gap-x-10 gap-y-4 border-t border-border pt-6 sm:grid-cols-2">
          {entry.secondary.map((item) => (
            <div key={item.label} className="flex flex-col gap-1">
              <dt className="kicker">{item.label}</dt>
              <dd className="display num text-[1.375rem]">
                <span className="text-muted-foreground">{item.base}</span>
                <span aria-hidden className="px-2 text-muted-foreground">
                  →
                </span>
                <span className="text-foreground">{item.ours}</span>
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
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
            barGap={2}
          >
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
            <Bar
              dataKey="base"
              fill="var(--chart-2)"
              radius={[0, 2, 2, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="ours"
              fill="var(--chart-1)"
              radius={[0, 2, 2, 0]}
              isAnimationActive={false}
            />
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
            <TableRow
              key={row.cells.join("|")}
              highlight={row.ours === true}
              className={cn(row.ours && "bg-accent-soft")}
            >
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
        <p className="max-w-[72ch] text-sm leading-[1.75] text-muted-foreground">{caption}</p>
      ) : null}
    </div>
  );
}

export function FtEntryPage({ entry }: { entry: FtEntry }) {
  return (
    <article className="report animate-fade-in space-y-20 md:space-y-24">
      <header className="space-y-10">
        <div className="max-w-[46rem] space-y-6">
          <p className="kicker flex flex-wrap items-center gap-2">
            <Link to="/" className="transition-colors hover:text-foreground">
              All writeups
            </Link>
            <span aria-hidden className="text-border">
              /
            </span>
            <span>Post-training</span>
            <span aria-hidden className="text-border">
              /
            </span>
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-primary">
              Fine-tune
            </span>
          </p>
          <h1 className="display text-[2.375rem] leading-[1.08] sm:text-[3.25rem]">
            {entry.title}
          </h1>
          <p className="lede max-w-[40rem]">{entry.summary}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="text-foreground">@pavanmanishd</span>
            <span aria-hidden>·</span>
            <span>LoRA fine-tune</span>
            <span aria-hidden>·</span>
            <span className="font-mono text-[0.8125rem]">{entry.baseModel}</span>
          </p>
        </div>
        <Headline entry={entry} />
        <dl className="grid gap-6 border-t border-border pt-6 sm:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-1">
            <dt className="kicker">Trained adapter</dt>
            <dd className="break-words text-[0.9375rem]">
              <a
                className="underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                href={entry.model.href}
              >
                {entry.model.label}
              </a>
            </dd>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <dt className="kicker">Dataset</dt>
            <dd className="break-words text-[0.9375rem]">
              <a
                className="underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                href={entry.dataset.href}
              >
                {entry.dataset.label}
              </a>
            </dd>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <dt className="kicker">Base model</dt>
            <dd className="break-words font-mono text-[0.8125rem]">
              {entry.baseModel}
              {entry.baseModelRevision ? ` @ ${entry.baseModelRevision}` : ""}
            </dd>
          </div>
        </dl>
        {entry.plainWords?.length ? (
          <Callout title="In plain words" className="max-w-[48rem]">
            <div className="space-y-3">
              {entry.plainWords.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </Callout>
        ) : null}
      </header>

      <Section
        title={entry.buckets.title}
        eyebrow="Results by difficulty"
        aside={entry.buckets.unit === "%" ? "exact match, %" : "accuracy"}
      >
        <figure className="space-y-3">
          <div className="soft-panel px-5 py-7 sm:px-8">
            <BucketChart entry={entry} />
          </div>
          <figcaption className="max-w-[72ch] px-1 text-sm leading-[1.75] text-muted-foreground">
            {entry.buckets.caption}
          </figcaption>
        </figure>
      </Section>

      {entry.comparison ? (
        <Section title={entry.comparison.title} eyebrow="How it compares">
          <DataTable
            columns={entry.comparison.columns}
            rows={entry.comparison.rows}
            caption={entry.comparison.caption}
          />
        </Section>
      ) : null}

      {entry.generalCheck ? (
        <Section title={entry.generalCheck.title} eyebrow="Did it forget anything">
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
            <p className="reading">{entry.generalCheck.caption}</p>
            {entry.generalCheck.note ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {entry.generalCheck.note}
              </p>
            ) : null}
          </div>
        </Section>
      ) : null}

      <Section title="Data" eyebrow="Where the training data came from">
        <KeyValueGrid items={entry.data} />
      </Section>

      {entry.example ? (
        <Section title={entry.example.title} eyebrow="Example">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-semibold">{entry.example.inputLabel}</p>
              <pre className="overflow-x-auto rounded-xl bg-surface p-5 font-mono text-[0.8125rem] leading-relaxed">
                <code>{entry.example.input}</code>
              </pre>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-semibold">{entry.example.outputLabel}</p>
              <pre className="overflow-x-auto rounded-xl bg-surface p-5 font-mono text-[0.8125rem] leading-relaxed">
                <code>{entry.example.output}</code>
              </pre>
            </div>
          </div>
        </Section>
      ) : null}

      <Section title="Method" eyebrow="How we trained it">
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
                <p key={paragraph.slice(0, 40)} className="reading">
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

      <Section title="How to reproduce" eyebrow="Try it yourself">
        <div className="max-w-[72ch] space-y-4">
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? <p className="reading">{entry.reproduceNote}</p> : null}
          <p className="pt-1">
            <Badge variant="outline">code: {entry.code}</Badge>
          </p>
        </div>
      </Section>

      <Section title="Platforms used" eyebrow="Where it ran">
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

      <Section title="Limits" eyebrow="The fine print">
        <BulletList items={entry.limits} />
      </Section>

      <nav className="flex items-center justify-between border-t border-border pt-8 text-sm">
        <Link to="/" className="text-muted-foreground transition-colors hover:text-foreground">
          ← All nine writeups
        </Link>
        <a href="#main" className="text-muted-foreground transition-colors hover:text-foreground">
          Back to top ↑
        </a>
      </nav>
    </article>
  );
}
