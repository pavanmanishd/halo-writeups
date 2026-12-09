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
import { BulletList, KeyValueGrid } from "@/components/section";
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
    { label: "Base", value: entry.baseRef },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
            {item.label}
          </dt>
          <dd className="mt-0.5 truncate font-mono text-[0.8125rem]" title={item.value}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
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
      <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
        <span className="num text-primary">{String(n).padStart(2, "0")}</span>
        <span className="mx-2" aria-hidden>
          /
        </span>
        {kicker}
      </p>
      <h2 className="text-xl font-semibold leading-snug sm:text-2xl">{title}</h2>
      {lead ? (
        <p className="max-w-[68ch] text-[0.9375rem] leading-relaxed text-muted-foreground">
          {lead}
        </p>
      ) : null}
    </header>
  );
}

function ChangeCard({ change, index }: { change: Change; index: number }) {
  const rows = [
    { label: "The cost", value: change.why },
    { label: "The change", value: change.how },
    { label: "Numerics", value: change.numerics },
    { label: "Measured", value: change.effect },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value));
  return (
    <article className="rounded-lg border border-border bg-card">
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 border-b border-border px-5 py-3.5">
        <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {index + 1}
        </span>
        <h3 className="min-w-0 text-[0.9375rem] font-semibold leading-relaxed">{change.what}</h3>
        {change.flag ? (
          <code className="col-start-2 w-fit max-w-full break-all rounded bg-muted px-1.5 py-0.5 font-mono text-[0.75rem] text-muted-foreground">
            {change.flag}
          </code>
        ) : null}
      </header>
      <dl className="divide-y divide-border">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-1 px-5 py-3 sm:grid-cols-[7rem_1fr] sm:gap-5">
            <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground sm:pt-[3px]">
              {row.label}
            </dt>
            <dd className="text-[0.9375rem] leading-relaxed text-muted-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function Details({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-lg border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm font-medium">
        {summary}
        <span
          aria-hidden
          className="text-muted-foreground transition-transform group-open:rotate-45"
        >
          +
        </span>
      </summary>
      <div className="border-t border-border px-5 py-4">{children}</div>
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
      show: Boolean(entry.inShort?.length || entry.abstract?.length),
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
      <header className="report-header space-y-7 pb-12 md:pb-16">
        <div className="flex flex-wrap items-center gap-2 text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Halo writeups
          </Link>
          <span aria-hidden>/</span>
          <span>Optimization</span>
          <span aria-hidden>·</span>
          <span>{entry.category}</span>
          <span aria-hidden>·</span>
          <span className="font-mono normal-case tracking-normal">{entry.slug}</span>
        </div>
        <h1 className="max-w-[22ch] text-balance text-3xl font-semibold leading-[1.16] md:text-[2.75rem]">
          {entry.title}
        </h1>
        <p className="max-w-[66ch] text-base leading-[1.8] text-muted-foreground sm:text-lg">
          {entry.summary}
        </p>
        {entry.kpis?.length ? <KpiStrip items={entry.kpis} /> : <DefaultKpis entry={entry} />}
        <div className="border-y border-border py-4">
          <MetaRow entry={entry} />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[10.5rem_minmax(0,1fr)] lg:gap-12">
        <aside className="report-contents min-w-0">
          <ContentsRail items={sections} />
        </aside>

        <div className="report-body min-w-0 space-y-14 md:space-y-20">
          {entry.inShort?.length || entry.abstract?.length ? (
            <section className="space-y-6">
              <SectionHead n={number("summary")} id="summary" kicker="Summary" title="In short" />
              {entry.inShort?.length ? (
                <ol className="grid gap-3 md:grid-cols-3">
                  {entry.inShort.map((line, i) => (
                    <li key={line} className="rounded-lg border border-primary/25 bg-primary/5 p-4">
                      <span className="num text-xs font-bold text-primary">{i + 1}</span>
                      <p className="mt-1.5 text-sm leading-relaxed">{line}</p>
                    </li>
                  ))}
                </ol>
              ) : null}
              {entry.abstract?.length ? (
                <div className="max-w-[68ch] space-y-4 text-[0.9375rem] leading-[1.75] text-muted-foreground">
                  {entry.abstract.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="space-y-6">
            <SectionHead
              n={number("results")}
              id="results"
              kicker="Results"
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
              kicker="Phases"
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
              kicker="Mechanism"
              title="How it works"
              lead={`${entry.changes.length} changes, each aimed at one cost of the base run. The drawing shows where each acts; the cards below say what it costs on the base, what changed, what it does to the numbers and what it measured.`}
            />
            {entry.diagram ? (
              <Figure n={fig()} title="Where each change acts" caption={entry.diagramCaption}>
                <Diagram kind={entry.diagram} />
              </Figure>
            ) : null}
            <div className="space-y-4">
              {entry.changes.map((change, index) => (
                <ChangeCard key={change.what} change={change} index={index} />
              ))}
            </div>
            {entry.extras?.length ? (
              <div className="space-y-2">
                <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Also on this branch
                </p>
                <BulletList items={entry.extras} />
              </div>
            ) : null}
          </section>

          {entry.ladder ? (
            <section className="space-y-6">
              <SectionHead
                n={number("built")}
                id="built"
                kicker="Ablation"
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
              kicker="Numerics"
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
            <div className={correctness ? "rounded-lg border border-border bg-card p-5" : ""}>
              <h3 className="mb-3 text-sm font-semibold">Differences from the base</h3>
              <BulletList items={entry.differences} />
            </div>
          </section>

          {entry.headroom?.length ? (
            <section className="space-y-6">
              <SectionHead
                n={number("headroom")}
                id="headroom"
                kicker="Next"
                title="What is left"
              />
              <BulletList items={entry.headroom} />
            </section>
          ) : null}

          <section className="space-y-6">
            <SectionHead
              n={number("reproduce")}
              id="reproduce"
              kicker="Commands"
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
              kicker="Appendix"
              title="Setup, terms and limits"
            />
            {entry.setup?.length ? (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">How it was measured</h3>
                <KeyValueGrid items={entry.setup} />
              </div>
            ) : null}
            {entry.glossary?.length ? (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Terms</h3>
                <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {entry.glossary.map((g) => (
                    <div key={g.term}>
                      <dt className="text-sm font-medium">{g.term}</dt>
                      <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                        {g.meaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Platforms used</h3>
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
                <h3 className="text-sm font-semibold">What it builds on</h3>
                <BulletList items={entry.buildsOn} />
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Limits</h3>
                <BulletList items={entry.limits} />
              </div>
            </div>
          </section>

          <nav className="border-t border-border pt-6 text-sm">
            <Link to="/" className="underline underline-offset-4 hover:text-primary">
              All nine entries
            </Link>
          </nav>
        </div>
      </div>
    </article>
  );
}
