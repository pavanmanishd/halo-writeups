import type * as React from "react";
import { Link } from "@tanstack/react-router";

import { CommandList } from "@/components/code-block";
import { EndToEndChart, LadderChart, LossChart, NumericsTable } from "@/components/opt/charts";
import { Diagram } from "@/components/opt/diagrams";
import {
  ContentsRail,
  Figure,
  KpiStrip,
  LaunchAnatomy,
  LaunchBars,
  LossGapChart,
  MemoryDumbbell,
  SpeedupDots,
  startupGain,
  Swatches,
  Waterfall,
} from "@/components/opt/figures";
import {
  LaunchTable,
  launchGain,
  PhaseNotes,
  PhaseTable,
  phaseTotals,
} from "@/components/opt/phases";
import { PointsTable } from "@/components/opt/points";
import { BulletList, Callout, KeyValueGrid } from "@/components/section";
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
import { formatSpeedup, speedup } from "@/lib/format";

function MetaRow({ entry }: { entry: OptEntry }) {
  const items = [
    { label: "Model", value: entry.model },
    { label: "Reference row", value: entry.row },
    { label: "Hardware", value: entry.hardware },
    { label: "Branch", value: entry.branch },
    { label: "Base commit", value: entry.baseRef },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="kicker">{item.label}</dt>
          <dd
            className="mt-1 truncate font-mono text-[0.8125rem] text-foreground"
            title={item.value}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function readingMinutes(entry: OptEntry) {
  const text = [
    entry.summary,
    ...(entry.abstract ?? []),
    ...(entry.plainWords ?? []),
    ...entry.changes.flatMap((c) => [c.why, c.how, c.numerics, c.effect ?? ""]),
    ...entry.differences,
    ...(entry.headroom ?? []),
  ].join(" ");
  return Math.max(3, Math.round(text.split(/\s+/).length / 220) + 2);
}

function ReadingGuide({ entry }: { entry: OptEntry }) {
  const cpu = entry.hardware.toLowerCase().includes("cpu");
  return (
    <Callout tone="note" title="How to read the numbers">
      <ul className="space-y-2">
        <li>
          A speedup such as 2.00x means the same work takes half the time. Every number compares
          this branch with the unchanged base code, run in the same job on the same machine.
        </li>
        <li>
          The row gain is the competition's score: the speedup at each measured point of the
          reference row, combined with a geometric mean.
        </li>
        <li>
          {cpu
            ? "On this row the timed work is the dataset bake on 16 pinned CPUs: reading raw text, tokenizing it and writing the training-ready dataset."
            : "A launch is start-up (loading code, the model and the data) followed by the training steps. The kit times the steps; a real run pays for both, so we report both."}
        </li>
        <li>A result counts only if every kit check passes on every repeat.</li>
      </ul>
    </Callout>
  );
}

/** Two headline numbers for entries that carry no KPI list of their own. */
function DefaultKpis({ entry }: { entry: OptEntry }) {
  const gain = rowGain(entry);
  const totals = phaseTotals(entry);
  const point = phasePointOf(entry);
  const measured = entry.points.filter((p) => p.fits !== false).length;
  const whole = launchGain(entry);
  return (
    <KpiStrip
      items={[
        {
          value: formatSpeedup(gain),
          label: "Row gain",
          detail: `Geometric mean of ${measured} ${measured === 1 ? "point" : "points"}; ${formatSpeedup(point.ours / point.base)} at ${point.label}.`,
        },
        {
          value: formatSpeedup(whole ?? totals.gain),
          label: "One launch, end to end",
          detail: `Start-up plus the measured work at ${entry.phasePoint ?? point.label}.`,
        },
      ]}
    />
  );
}

function SectionHead({
  n,
  id,
  kicker,
  title,
  lead,
}: {
  n: number;
  id: string;
  kicker: string;
  title: string;
  lead?: string | undefined;
}) {
  return (
    <header id={id} className="report-section-head scroll-mt-32 space-y-3 lg:scroll-mt-24">
      <p className="kicker">
        <span className="num text-primary">Part {n}</span>
        <span className="mx-2 text-border" aria-hidden>
          /
        </span>
        {kicker}
      </p>
      <h2 className="display text-[1.875rem] leading-[1.15] sm:text-[2.25rem]">{title}</h2>
      {lead ? <p className="reading max-w-[64ch]">{lead}</p> : null}
    </header>
  );
}

function ChangeCard({ change, index }: { change: Change; index: number }) {
  const rows = [
    { label: "Why it was slow", value: change.why },
    { label: "What we changed", value: change.how },
    { label: "Effect on the numbers", value: change.numerics },
    { label: "What it measured", value: change.effect },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value));
  return (
    <article className="grid gap-x-6 gap-y-4 border-t border-border pt-8 sm:grid-cols-[3rem_minmax(0,1fr)]">
      <span
        aria-hidden
        className="display num flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-lg text-primary"
      >
        {index + 1}
      </span>
      <div className="min-w-0 space-y-4">
        <header className="space-y-2">
          <h3 className="display text-[1.375rem] leading-snug">{change.what}</h3>
          {change.flag ? (
            <code className="inline-block max-w-full break-all rounded-md bg-surface px-2 py-1 text-[0.75rem] text-muted-foreground">
              {change.flag}
            </code>
          ) : null}
        </header>
        <dl className="space-y-4">
          {rows.map((row) => (
            <div key={row.label} className="space-y-1">
              <dt className="text-sm font-semibold text-foreground">{row.label}</dt>
              <dd className="reading max-w-[64ch]">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}

function Details({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className="group border-y border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-[0.9375rem] font-medium text-foreground transition-colors hover:text-primary">
        {summary}
        <span
          aria-hidden
          className="display text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45"
        >
          +
        </span>
      </summary>
      <div className="pb-6 pt-2">{children}</div>
    </details>
  );
}

export function OptEntryPage({ entry }: { entry: OptEntry }) {
  const gain = rowGain(entry);
  const hasPlan = entry.points.some((p) => p.planLayers !== undefined);
  const launches = entry.launches ?? [];
  const fitted = entry.points.filter((p) => p.fits !== false && p.base > 0);
  const speedups = fitted.map((p) => p.ours / p.base);
  const wholes = launches.map((l) => speedup(l.wholeBase, l.wholeOurs));
  const correctness = Boolean(entry.lossGap || entry.lossCurve || entry.numerics?.length);

  let figure = 0;
  const fig = () => ++figure;

  const sections = [
    {
      id: "summary",
      label: "In short",
      show: true,
    },
    { id: "results", label: "Results", show: true },
    { id: "time", label: "Where the time goes", show: true },
    { id: "how", label: "How it works", show: true },
    { id: "built", label: "How the gain was built", show: Boolean(entry.ladder) },
    { id: "memory", label: "Memory", show: hasPlan },
    { id: "correctness", label: "Correctness", show: true },
    { id: "headroom", label: "What is left", show: Boolean(entry.headroom?.length) },
    { id: "reproduce", label: "Reproduce", show: true },
    { id: "appendix", label: "Setup, terms, limits", show: true },
  ].filter((s) => s.show);
  const number = (id: string) => sections.findIndex((s) => s.id === id) + 1;

  return (
    <article className="report animate-fade-in">
      <header className="report-header space-y-8 pb-14 md:pb-20">
        <div className="max-w-[46rem] space-y-6">
          <p className="kicker flex flex-wrap items-center gap-2">
            <Link to="/" className="transition-colors hover:text-foreground">
              All writeups
            </Link>
            <span aria-hidden className="text-border">
              /
            </span>
            <span>Optimization</span>
            <span aria-hidden className="text-border">
              /
            </span>
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-primary">
              {entry.category}
            </span>
          </p>
          <h1 className="display text-[2.375rem] leading-[1.08] sm:text-[3.25rem]">
            {entry.title}
          </h1>
          <p className="lede max-w-[40rem]">{entry.summary}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="text-foreground">@pavanmanishd</span>
            <span aria-hidden>·</span>
            <span>{entry.hardware}</span>
            <span aria-hidden>·</span>
            <span>
              base <span className="font-mono text-[0.8125rem]">{entry.baseRef}</span>
            </span>
            <span aria-hidden>·</span>
            <span>{readingMinutes(entry)} min read</span>
          </p>
        </div>
        {entry.kpis?.length ? <KpiStrip items={entry.kpis} /> : <DefaultKpis entry={entry} />}
        <div className="border-t border-border pt-6">
          <MetaRow entry={entry} />
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-16">
        <aside className="report-contents min-w-0">
          <ContentsRail items={sections} />
        </aside>

        <div className="report-body min-w-0 space-y-20 md:space-y-28">
          <section className="space-y-8">
            <SectionHead
              n={number("summary")}
              id="summary"
              kicker="The short version"
              title="In short"
            />
            {entry.plainWords?.length ? (
              <Callout title="In plain words">
                <div className="space-y-3">
                  {entry.plainWords.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </Callout>
            ) : null}
            {entry.inShort?.length ? (
              <ol className="space-y-0">
                {entry.inShort.map((line, i) => (
                  <li
                    key={line}
                    className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 border-t border-border py-5 last:border-b"
                  >
                    <span className="display num text-[1.75rem] leading-none text-primary">
                      {i + 1}
                    </span>
                    <p className="reading max-w-[62ch] text-foreground">{line}</p>
                  </li>
                ))}
              </ol>
            ) : null}
            {entry.abstract?.length ? (
              <div className="reading max-w-[64ch] space-y-5">
                {entry.abstract.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            ) : null}
            <ReadingGuide entry={entry} />
          </section>

          <section className="space-y-6">
            <SectionHead
              n={number("results")}
              id="results"
              kicker="What we measured"
              title={`${formatSpeedup(gain)} over the row, faster at every point`}
              lead={entry.runNotes?.join(" ")}
            />
            <Figure
              n={fig()}
              title={`Speedup at each point: ${formatSpeedup(Math.min(...speedups))} to ${formatSpeedup(Math.max(...speedups))}`}
              caption={`Each dot is this branch's ${entry.unit} over the base's at one point of ${entry.row}, the median of 3 interleaved launches per side. The bottom bar is the kit's row gain, the geometric mean over the points both sides fit. Hover a dot for both rates.`}
            >
              <SpeedupDots entry={entry} />
            </Figure>
            <Details summary="The kit's table: rates, peak memory and every check per point">
              <PointsTable entry={entry} />
            </Details>
          </section>

          <section className="space-y-6">
            <SectionHead
              n={number("time")}
              id="time"
              kicker="One launch, end to end"
              title="Where the time goes"
              lead={
                launches.length
                  ? `A launch is start-up followed by training steps. The kit scores the steps; a run also pays the start-up, so this page reports both. Over the row a whole launch runs ${formatSpeedup(launchGain(entry) ?? 1)} faster, from ${formatSpeedup(Math.min(...wholes))} to ${formatSpeedup(Math.max(...wholes))} by point.`
                  : "The phases of one measured run, base against this branch."
              }
            />
            {entry.anatomy?.length ? (
              <Figure
                n={fig()}
                title={entry.anatomyTitle ?? "One launch, phase by phase"}
                caption={entry.anatomyCaption}
              >
                <LaunchAnatomy anatomy={entry.anatomy} />
              </Figure>
            ) : null}
            {launches.length ? (
              <Figure
                n={fig()}
                title={`Every point: start-up ${formatSpeedup(startupGain(entry))} faster, steps ${formatSpeedup(gain)}, the launch ${formatSpeedup(launchGain(entry) ?? 1)}`}
                caption="Medians of three launches per side in the same job. Start-up runs from the process start to the end of step 1; training steps are every step after it. Where steps are short, start-up is most of the launch, and its own speedup decides the total."
              >
                <LaunchBars entry={entry} />
              </Figure>
            ) : null}
            {launches.length ? (
              <Figure
                n={fig()}
                title="The longer the steps, the closer a launch gets to the step speedup"
                caption="With p the steps' share of a base launch, s the step speedup and a the start-up speedup, a launch speeds up by 1 / ((1 − p) / a + p / s). The dashed curve holds start-up fixed (a = 1), which is all a step-only change earns; the solid curve uses this branch's measured a and s; the dots are the measured launches."
              >
                <EndToEndChart entry={entry} />
              </Figure>
            ) : null}
            <Details summary={`Exact seconds per phase${launches.length ? " and per point" : ""}`}>
              <div className="space-y-5">
                <PhaseTable entry={entry} />
                <PhaseNotes entry={entry} />
                {launches.length ? <LaunchTable entry={entry} /> : null}
              </div>
            </Details>
          </section>

          <section className="space-y-6">
            <SectionHead
              n={number("how")}
              id="how"
              kicker="The changes"
              title="How it works"
              lead={`${entry.changes.length} changes, each aimed at one cost of the base run. The drawing shows where each acts; the cards below say what it costs on the base, what changed, what it does to the numbers and what it measured.`}
            />
            {entry.diagram ? (
              <Figure n={fig()} title="Where each change acts" caption={entry.diagramCaption}>
                <Diagram kind={entry.diagram} />
              </Figure>
            ) : null}
            <div className="space-y-10">
              {entry.changes.map((change, index) => (
                <ChangeCard key={change.what} change={change} index={index} />
              ))}
            </div>
            {entry.extras?.length ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">Also on this branch</p>
                <BulletList items={entry.extras} />
              </div>
            ) : null}
          </section>

          {entry.ladder ? (
            <section className="space-y-6">
              <SectionHead
                n={number("built")}
                id="built"
                kicker="Step by step"
                title="How the gain was built"
                lead="Each stage below is a full kit row, measured as the branch grew. The gains multiply: each bar is the factor its stage added over the one before."
              />
              <Figure
                n={fig()}
                title={`${entry.ladder.stages.length} stages multiply to ${formatSpeedup(entry.ladder.stages[entry.ladder.stages.length - 1]?.gain ?? gain)}`}
                caption={entry.ladder.stages.map((s) => `${s.label}: ${s.source}.`).join(" ")}
              >
                <Waterfall ladder={entry.ladder} />
              </Figure>
              <Figure
                n={fig()}
                title="Which points each stage moved"
                caption={entry.ladder.caption}
              >
                <LadderChart ladder={entry.ladder} />
              </Figure>
            </section>
          ) : null}

          {hasPlan ? (
            <section className="space-y-6">
              <SectionHead
                n={number("memory")}
                id="memory"
                kicker="Memory"
                title="Memory saved is spent on recomputing less"
                lead={entry.memoryNote}
              />
              <Figure
                n={fig()}
                title={entry.memoryTitle ?? "Peak memory per point"}
                legend={
                  <Swatches
                    items={[
                      { label: "base", color: "var(--chart-2)" },
                      { label: "this branch", color: "var(--chart-1)" },
                    ]}
                  />
                }
                caption={`Peak allocated GiB per point, both sides. The right column is how many of the 52 layers the checkpointing plan kept out of a checkpoint on this branch; the base keeps none.${entry.memoryBudget ? ` The dashed line is the plan's budget, about ${entry.memoryBudget} GiB.` : ""}`}
              >
                <MemoryDumbbell entry={entry} budget={entry.memoryBudget} />
              </Figure>
            </section>
          ) : null}

          <section className="space-y-6">
            <SectionHead
              n={number("correctness")}
              id="correctness"
              kicker="Does it still train the same"
              title="Correctness"
              lead="Speed counts only if the model trains the same. The kit runs both sides on the same batches, checks every repeat's losses against the base's, and fails the point if one leaves its band."
            />
            {entry.lossGap ? (
              <Figure n={fig()} title={entry.lossGap.title} caption={entry.lossGap.caption}>
                <LossGapChart gap={entry.lossGap} />
              </Figure>
            ) : null}
            {entry.lossCurve ? (
              <Figure
                n={fig()}
                title={`The two loss curves at ${entry.lossCurve.point} lie on top of each other`}
                caption="Loss at every step of one launch, the median over three launches per side."
              >
                <LossChart curve={entry.lossCurve} />
              </Figure>
            ) : null}
            {entry.numerics?.length ? (
              <Details summary="Step-1 and mean loss at every point">
                <div className="space-y-3">
                  <NumericsTable rows={entry.numerics} />
                  {entry.numericsNote ? (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {entry.numericsNote}
                    </p>
                  ) : null}
                </div>
              </Details>
            ) : null}
            <Callout tone={correctness ? "good" : "accent"} title="Differences from the base">
              <ul className="space-y-2">
                {entry.differences.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </Callout>
          </section>

          {entry.headroom?.length ? (
            <section className="space-y-6">
              <SectionHead
                n={number("headroom")}
                id="headroom"
                kicker="Open questions"
                title="What is left"
              />
              <BulletList items={entry.headroom} />
            </section>
          ) : null}

          <section className="space-y-6">
            <SectionHead
              n={number("reproduce")}
              id="reproduce"
              kicker="Try it yourself"
              title="Reproduce it"
            />
            <CommandList commands={entry.reproduce} />
            {entry.reproduceNote ? (
              <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
                {entry.reproduceNote}
              </p>
            ) : null}
            <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">branch {entry.branch}</Badge>
              <Badge variant="outline">base {entry.baseRef}</Badge>
            </p>
          </section>

          <section className="space-y-8">
            <SectionHead
              n={number("appendix")}
              id="appendix"
              kicker="The fine print"
              title="Setup, terms and limits"
            />
            {entry.setup?.length ? (
              <div className="space-y-3">
                <h3 className="display text-xl">How it was measured</h3>
                <KeyValueGrid items={entry.setup} />
              </div>
            ) : null}
            {entry.glossary?.length ? (
              <div className="space-y-3">
                <h3 className="display text-xl">Terms</h3>
                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {entry.glossary.map((g) => (
                    <div key={g.term}>
                      <dt className="text-[0.9375rem] font-semibold">{g.term}</dt>
                      <dd className="mt-1 text-[0.9375rem] leading-relaxed text-prose">
                        {g.meaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
            <div className="space-y-3">
              <h3 className="display text-xl">Platforms used</h3>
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
            </div>
            <div className="grid gap-8 md:grid-cols-2">
              <div className="space-y-3">
                <h3 className="display text-xl">What it builds on</h3>
                <BulletList items={entry.buildsOn} />
              </div>
              <div className="space-y-3">
                <h3 className="display text-xl">Limits</h3>
                <BulletList items={entry.limits} />
              </div>
            </div>
          </section>

          <nav className="flex items-center justify-between border-t border-border pt-8 text-sm">
            <Link to="/" className="text-muted-foreground transition-colors hover:text-foreground">
              ← All nine writeups
            </Link>
            <a
              href="#summary"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to top ↑
            </a>
          </nav>
        </div>
      </div>
    </article>
  );
}
