import type * as React from "react";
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
import {
  EndToEndChart,
  LadderBars,
  LadderChart,
  LossChart,
  MemoryChart,
  NumericsTable,
  PlanTable,
} from "@/components/opt/charts";
import { Diagram } from "@/components/opt/diagrams";
import { ChartLegend, PointsChart, PointsTable } from "@/components/opt/points";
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
import { phasePointOf, rowGain } from "@/data/entries";
import type { Change, OptEntry } from "@/data/types";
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

function Contents({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Contents" className="rounded-lg border border-border bg-card px-5 py-4">
      <p className="mb-2 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
        Contents
      </p>
      <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById(item.id)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="text-left text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <span className="num mr-2 text-xs">{index + 1}.</span>
              {item.label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function ChangeBlock({ change, index }: { change: Change; index: number }) {
  const rows = [
    { label: "Cost it removes", value: change.why },
    { label: "How it works", value: change.how },
    { label: "Numerics", value: change.numerics },
    { label: "Measured alone", value: change.effect },
  ].filter((row) => row.value);
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="num flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {index + 1}
        </span>
        <h3 className="text-[0.9375rem] font-semibold">{change.what}</h3>
        {change.flag ? (
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.75rem] text-muted-foreground">
            {change.flag}
          </code>
        ) : null}
      </div>
      <dl className="mt-3 space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-4">
            <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground sm:pt-[3px]">
              {row.label}
            </dt>
            <dd className="text-[0.9375rem] leading-relaxed text-muted-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 max-w-[72ch] text-xs leading-relaxed text-muted-foreground">{children}</p>
  );
}

export function OptEntryPage({ entry }: { entry: OptEntry }) {
  const hasPlan = entry.points.some((p) => p.planLayers !== undefined);
  const contents = [
    entry.abstract?.length ? { id: "overview", label: "Overview" } : null,
    entry.setup?.length ? { id: "setup", label: "Setup" } : null,
    { id: "points", label: "Every point" },
    { id: "phases", label: "Where the time goes" },
    entry.ladder ? { id: "ladder", label: "How the gain was built" } : null,
    { id: "mechanism", label: "What changed" },
    hasPlan ? { id: "memory", label: "Memory and the checkpointing plan" } : null,
    { id: "correctness", label: "Correctness" },
    entry.headroom?.length ? { id: "headroom", label: "What is left" } : null,
    { id: "reproduce", label: "How to reproduce" },
    { id: "limits", label: "Platforms, dependencies and limits" },
  ].filter((item): item is { id: string; label: string } => item !== null);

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
        {entry.abstract?.length ? <Contents items={contents} /> : null}
      </header>

      {entry.abstract?.length ? (
        <Section id="overview" title="Overview" eyebrow="Abstract">
          <div className="max-w-[68ch] space-y-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
            {entry.abstract.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Section>
      ) : null}

      {entry.setup?.length ? (
        <Section id="setup" title="Setup" eyebrow="How it was measured">
          <KeyValueGrid items={entry.setup} />
        </Section>
      ) : null}

      <Section
        id="points"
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

      <Section
        id="phases"
        title="Where the time goes"
        eyebrow="Phases"
        aside={`one launch at ${entry.phasePoint ?? entry.points[0]?.label}`}
      >
        <div className="space-y-5">
          <PhaseTable entry={entry} />
          <PhaseChart entry={entry} />
          <PhaseNotes entry={entry} />
          {entry.launches?.length ? (
            <>
              <div className="space-y-2 pt-2">
                <h3 className="text-sm font-semibold">Every point, one launch each</h3>
                <LaunchTable entry={entry} />
              </div>
              <div className="pt-2">
                <h3 className="text-sm font-semibold">
                  End to end against the steps' share of a launch
                </h3>
                <EndToEndChart entry={entry} />
                <Caption>
                  A launch is start-up followed by training steps. With p the steps' share of a base
                  launch, s the step speedup and a the start-up speedup, the whole launch speeds up
                  by 1 / ((1 − p) / a + p / s). The dashed curve keeps start-up unchanged (a = 1),
                  which is what a step-only change earns; the solid curve uses this branch's
                  measured a and s; the dots are the measured launches. Short launches are mostly
                  start-up, so start-up work lifts the left of the chart, where step work alone
                  earns least.
                </Caption>
              </div>
            </>
          ) : null}
        </div>
      </Section>

      {entry.ladder ? (
        <Section id="ladder" title="How the gain was built" eyebrow="Full rows, in order">
          <div className="space-y-6">
            <LadderBars ladder={entry.ladder} />
            <div>
              <LadderChart ladder={entry.ladder} />
              <Caption>{entry.ladder.caption}</Caption>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stage</TableHead>
                  <TableHead className="text-right">Row gain</TableHead>
                  <TableHead>Measured on</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entry.ladder.stages.map((stage) => (
                  <TableRow key={stage.label}>
                    <TableCell className="font-medium">{stage.label}</TableCell>
                    <TableCell className="num text-right">{formatSpeedup(stage.gain)}</TableCell>
                    <TableCell className="text-muted-foreground">{stage.source}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Section>
      ) : null}

      <Section id="mechanism" title="What changed" eyebrow="Mechanism">
        <div className="space-y-4">
          {entry.diagram ? (
            <div>
              <Diagram kind={entry.diagram} />
              {entry.diagramCaption ? <Caption>{entry.diagramCaption}</Caption> : null}
            </div>
          ) : null}
          {entry.changes.map((change, index) => (
            <ChangeBlock key={change.what} change={change} index={index} />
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

      {hasPlan ? (
        <Section id="memory" title="Memory and the checkpointing plan" eyebrow="Peak allocated GiB">
          <div className="space-y-5">
            {entry.memoryNote ? (
              <p className="max-w-[68ch] text-[0.9375rem] leading-relaxed text-muted-foreground">
                {entry.memoryNote}
              </p>
            ) : null}
            <MemoryChart entry={entry} />
            <PlanTable entry={entry} />
          </div>
        </Section>
      ) : null}

      <Section id="correctness" title="Correctness" eyebrow="Numerics">
        <div className="space-y-5">
          {entry.lossCurve ? (
            <div>
              <h3 className="text-sm font-semibold">Loss at every step, {entry.lossCurve.point}</h3>
              <LossChart curve={entry.lossCurve} />
              <Caption>
                Median over three launches per side. The two curves overlap to within a few
                thousandths.
              </Caption>
            </div>
          ) : null}
          {entry.numerics?.length ? (
            <div className="space-y-2">
              <NumericsTable rows={entry.numerics} />
              {entry.numericsNote ? <Caption>{entry.numericsNote}</Caption> : null}
            </div>
          ) : null}
          <div>
            <h3 className="mb-2 text-sm font-semibold">Differences from the base</h3>
            <BulletList items={entry.differences} />
          </div>
        </div>
      </Section>

      {entry.headroom?.length ? (
        <Section id="headroom" title="What is left" eyebrow="Remaining time in the step">
          <BulletList items={entry.headroom} />
        </Section>
      ) : null}

      <Section id="reproduce" title="How to reproduce" eyebrow="Commands">
        <div className="space-y-4">
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? (
            <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
              {entry.reproduceNote}
            </p>
          ) : null}
          <p className="flex flex-wrap gap-2 pt-2 text-xs text-muted-foreground">
            <Badge variant="outline">branch {entry.branch}</Badge>
            <Badge variant="outline">base {entry.baseRef}</Badge>
          </p>
        </div>
      </Section>

      <Section id="limits" title="Platforms, dependencies and limits" eyebrow="Context">
        <div className="space-y-6">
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
          <div>
            <h3 className="mb-2 text-sm font-semibold">What it builds on</h3>
            <BulletList items={entry.buildsOn} />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Limits</h3>
            <BulletList items={entry.limits} />
          </div>
        </div>
      </Section>

      <nav className="border-t border-border pt-6 text-sm">
        <Link to="/" className="underline underline-offset-4 hover:text-primary">
          All nine entries
        </Link>
      </nav>
    </article>
  );
}
