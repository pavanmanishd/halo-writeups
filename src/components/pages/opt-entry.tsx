import { Link } from "@tanstack/react-router";

import { CommandList } from "@/components/code-block";
import {
  LaunchTable,
  launchGain,
  PhaseChart,
  PhaseNotes,
  PhaseTable,
  phaseTotals,
} from "@/components/opt/phases";
import { ChartLegend, PointsChart, PointsTable } from "@/components/opt/points";
import { BulletList, Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { phasePointOf, rowGain } from "@/data/entries";
import type { OptEntry } from "@/data/types";
import { formatPercentChange, formatSpeedup } from "@/lib/format";

function MetaRow({ entry }: { entry: OptEntry }) {
  const items = [
    { label: "Model", value: entry.model },
    { label: "Reference row", value: entry.row },
    { label: "Hardware", value: entry.hardware },
  ];
  return (
    <dl className="grid gap-y-3 border-y border-border py-4 sm:grid-cols-3 sm:gap-x-8">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-0.5">
          <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
            {item.label}
          </dt>
          <dd className="break-words font-mono text-[0.8125rem]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Headline({ entry }: { entry: OptEntry }) {
  const gain = rowGain(entry);
  const totals = phaseTotals(entry);
  const point = phasePointOf(entry);
  const pointSpeedup = point.ours / point.base;
  const measuredCount = entry.points.filter((p) => p.fits !== false).length;
  const wholeLaunch = launchGain(entry);
  const launchCount = entry.launches?.length ?? 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-lg border border-border bg-card p-5">
        <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          End to end, one launch
        </p>
        <p className="mt-2 text-4xl font-semibold leading-none tracking-tight md:text-5xl">
          {formatSpeedup(wholeLaunch ?? totals.gain)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {wholeLaunch !== null
            ? `Start-up plus steps, geometric mean of ${launchCount} ${launchCount === 1 ? "point" : "points"}. ${formatSpeedup(totals.gain)} at ${entry.phasePoint ?? entry.points[0]?.label}.`
            : `${formatPercentChange(totals.gain).replace("+", "")} faster from launch to exit, at ${entry.phasePoint ?? entry.points[0]?.label}.`}
        </p>
      </div>
      <div className="rounded-lg border border-border bg-card p-5">
        <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          Row speedup, the kit's gain
        </p>
        <p className="mt-2 text-4xl font-semibold leading-none tracking-tight md:text-5xl">
          {formatSpeedup(gain)}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Geometric mean of {measuredCount} {measuredCount === 1 ? "point" : "points"}.{" "}
          {formatSpeedup(pointSpeedup)} at {point.label}.
        </p>
      </div>
    </div>
  );
}

export function OptEntryPage({ entry }: { entry: OptEntry }) {
  return (
    <article className="animate-fade-in space-y-10">
      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          <span>Optimization</span>
          <span aria-hidden>·</span>
          <span>{entry.category}</span>
          <span aria-hidden>·</span>
          <span className="font-mono normal-case tracking-normal">{entry.slug}</span>
        </div>
        <h1 className="max-w-[26ch] text-3xl font-semibold tracking-tight md:text-4xl">
          {entry.title}
        </h1>
        <MetaRow entry={entry} />
        <p className="max-w-[64ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
          {entry.summary}
        </p>
        <Headline entry={entry} />
        {entry.runNotes?.length ? (
          <ul className="space-y-1.5 text-sm leading-relaxed text-muted-foreground">
            {entry.runNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
      </header>

      <Section
        title="Where the time goes"
        eyebrow="Phases"
        aside={`one launch at ${entry.phasePoint ?? entry.points[0]?.label}`}
      >
        <div className="space-y-5">
          <PhaseTable entry={entry} />
          <PhaseChart entry={entry} />
          <PhaseNotes entry={entry} />
          {entry.launches?.length ? (
            <div className="space-y-2 pt-2">
              <h3 className="text-sm font-semibold">Every point, one launch each</h3>
              <LaunchTable entry={entry} />
            </div>
          ) : null}
        </div>
      </Section>

      <Section
        title="Every point"
        eyebrow={`${entry.unit}, base against this branch`}
        aside={`${entry.points.filter((p) => p.fits !== false).length} measured`}
      >
        <div className="space-y-5">
          <div>
            <PointsChart entry={entry} />
            <ChartLegend />
          </div>
          <PointsTable entry={entry} />
        </div>
      </Section>

      <Section title="What changed" eyebrow="Mechanism">
        <div className="max-w-[68ch] space-y-4">
          {entry.changes.map((change) => (
            <div key={change.what} className="border-l-2 border-primary/30 pl-4">
              <h3 className="text-[0.9375rem] font-semibold">{change.what}</h3>
              <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground">
                {change.how}
              </p>
            </div>
          ))}
        </div>
        {entry.extras?.length ? (
          <div className="mt-5 max-w-[68ch] space-y-2">
            <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              Also on this branch
            </p>
            <BulletList items={entry.extras} />
          </div>
        ) : null}
      </Section>

      <Section title="Differences from the base" eyebrow="Numerics">
        <BulletList items={entry.differences} />
      </Section>

      <Section title="How to reproduce" eyebrow="Commands">
        <div className="max-w-[68ch] space-y-4">
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? (
            <p className="text-sm leading-relaxed text-muted-foreground">{entry.reproduceNote}</p>
          ) : null}
          <p className="flex flex-wrap gap-2 pt-2 text-xs text-muted-foreground">
            <Badge variant="outline">branch {entry.branch}</Badge>
            <Badge variant="outline">base {entry.baseRef}</Badge>
          </p>
        </div>
      </Section>

      <Section title="Platforms used" eyebrow="Hardware and spend">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Platform</TableHead>
              <TableHead>What we used it for</TableHead>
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

      <Section title="What it builds on" eyebrow="Dependencies">
        <BulletList items={entry.buildsOn} />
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
