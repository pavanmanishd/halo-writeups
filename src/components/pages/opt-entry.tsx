import * as React from "react";

import { ArticleFoot, ReadProgress } from "@/components/article";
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
  Toc,
  Waterfall,
} from "@/components/opt/figures";
import {
  LaunchTable,
  launchGain,
  PhaseBarChart,
  PhaseNotes,
  PhaseTable,
  phaseTotals,
} from "@/components/opt/phases";
import { PointsTable } from "@/components/opt/points";
import {
  Aside,
  BulletList,
  Callout,
  DataTable,
  Details,
  KeyValueGrid,
  SectionHead,
} from "@/components/section";
import {
  AmdahlRunCalculator,
  CpuStageExplorer,
  HaloCommandBuilder,
} from "@/components/showcase/opt-workbench";
import { categoryLabel, phasePointOf, rowGain } from "@/data/entries";
import { TEAM_LEAD } from "@/data/shared";
import type { Change, OptEntry } from "@/data/types";
import { formatSpeedup, renderInlineCode, speedup } from "@/lib/format";

function readingMinutes(entry: OptEntry) {
  const text = [
    entry.summary,
    ...(entry.abstract ?? []),
    ...(entry.plainWords ?? []),
    ...entry.changes.flatMap((c) => [c.why, c.how, c.numerics, c.effect ?? ""]),
    ...entry.differences,
    ...(entry.headroom ?? []),
    ...(entry.dropped ?? []),
    entry.history?.lead ?? "",
  ].join(" ");
  return Math.max(3, Math.round(text.split(/\s+/).length / 220) + 2);
}

function ReadingGuide({ entry }: { entry: OptEntry }) {
  const cpu = entry.hardware.toLowerCase().includes("cpu");
  return (
    <Aside title="How to read the numbers">
      <ul className="list-prose">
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
    </Aside>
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
          detail:
            measured === 1
              ? `The kit's score: the timed work on the ${point.label}, base against this branch.`
              : `Geometric mean of ${measured} points; ${formatSpeedup(point.ours / point.base)} at ${point.label}.`,
        },
        {
          value: formatSpeedup(whole ?? totals.gain),
          label: "Whole run, end to end",
          detail: entry.hardware.toLowerCase().includes("cpu")
            ? "From process start to exit, including interpreter start, tokenizer load and file reads and writes."
            : `Start-up plus the measured work at ${entry.phasePoint ?? point.label}.`,
        },
      ]}
    />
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
    <section id={`change-${index + 1}`} aria-label={change.what}>
      <h3>
        <span className="mr-[0.45em] text-muted-foreground">{index + 1}.</span>
        {change.what}
      </h3>
      {change.flag ? (
        <p className="-mt-1">
          <code className="break-all">{change.flag}</code>
        </p>
      ) : null}
      {rows.map((row) => (
        <div key={row.label}>
          <h4>{row.label}</h4>
          <p>{renderInlineCode(row.value)}</p>
        </div>
      ))}
    </section>
  );
}

export function OptEntryPage({ entry }: { entry: OptEntry }) {
  const gain = rowGain(entry);
  const hasPlan = entry.points.some((p) => p.planLayers !== undefined);
  const launches = entry.launches ?? [];
  const hasCpuPhases = Boolean(entry.cpuPhases?.length);
  const fitted = entry.points.filter((p) => p.fits !== false && p.base > 0);
  const speedups = fitted.map((p) => p.ours / p.base);
  const wholes = launches.map((l) => speedup(l.wholeBase, l.wholeOurs));
  const cpu = entry.hardware.toLowerCase().includes("cpu");
  const single = speedups.length === 1;
  const detailed = entry.changes.some((c) => c.why || c.numerics || c.effect);
  const totalLayers = entry.totalLayers ?? 52;
  const hasStructuredSummary = Boolean(entry.inShort?.length || entry.abstract?.length);

  let figure = 0;
  const fig = () => ++figure;

  const sections = [
    { id: "summary", label: "In short", show: true },
    { id: "results", label: "Results", show: true },
    { id: "time", label: "Where the time goes", show: true },
    { id: "how", label: "How it works", show: true },
    { id: "built", label: "How the gain was built", show: Boolean(entry.ladder || entry.history) },
    { id: "memory", label: "Memory", show: hasPlan },
    { id: "correctness", label: "Correctness", show: true },
    {
      id: "headroom",
      label: "What is left",
      show: Boolean(entry.headroom?.length || entry.dropped?.length),
    },
    { id: "reproduce", label: "Reproduce", show: true },
    { id: "appendix", label: "Setup, terms, limits", show: true },
  ].filter((s) => s.show);
  const number = (id: string) => sections.findIndex((s) => s.id === id) + 1;

  /** Deduplicate appendix setup rows by normalized label so entry.setup overrides never double-render. */
  const setup = React.useMemo(() => {
    const byKey = new Map<string, { label: string; value: string }>();
    const raw = [
      { label: "Model", value: entry.model },
      { label: "Reference row", value: entry.row },
      { label: "Hardware", value: entry.hardware },
      { label: "Branch", value: entry.branch },
      { label: "Base commit", value: entry.baseRef },
      ...(entry.setup ?? []),
    ];
    for (const row of raw) {
      byKey.set(row.label.trim().toLowerCase(), row);
    }
    return Array.from(byKey.values());
  }, [entry]);

  return (
    <div className="has-rail">
      <ReadProgress />
      <ContentsRail items={sections} />
      <article className="col">
        <header className="article-head enter">
          <h1>{entry.title}</h1>
          <p className="meta">
            <span>
              Optimization, {(categoryLabel[entry.category] ?? entry.category).toLowerCase()}
            </span>
            <span>{entry.hardware}</span>
            <span>Team lead: {TEAM_LEAD}</span>
            <span>{readingMinutes(entry)} min read</span>
          </p>
          <p className="lede">{renderInlineCode(entry.summary)}</p>
          {entry.kpis?.length ? <KpiStrip items={entry.kpis} /> : <DefaultKpis entry={entry} />}
        </header>

        <div className="article enter" style={{ ["--i" as string]: 1 }}>
          <Toc items={sections} />

          <SectionHead n={number("summary")} id="summary" title="In short" />
          {entry.inShort?.length ? <BulletList ordered items={entry.inShort} /> : null}
          {entry.abstract?.map((p) => (
            <p key={p}>{renderInlineCode(p)}</p>
          ))}
          {!hasStructuredSummary && entry.plainWords?.length ? (
            <Callout title="In plain words">
              {entry.plainWords.map((p) => (
                <p key={p}>{renderInlineCode(p)}</p>
              ))}
            </Callout>
          ) : null}
          <Details
            wide={false}
            summary={
              hasStructuredSummary && entry.plainWords?.length
                ? "In plain words & how to read the numbers"
                : "How to read the numbers"
            }
          >
            {hasStructuredSummary && entry.plainWords?.length ? (
              <Callout title="In plain words">
                {entry.plainWords.map((p) => (
                  <p key={p}>{renderInlineCode(p)}</p>
                ))}
              </Callout>
            ) : null}
            <ReadingGuide entry={entry} />
          </Details>

          <SectionHead
            n={number("results")}
            id="results"
            title={
              single
                ? `${formatSpeedup(gain)} over the row`
                : `${formatSpeedup(gain)} over the row, faster at every point`
            }
            lead={entry.runNotes?.join(" ")}
          />
          <Figure
            n={fig()}
            title={
              single
                ? `Speedup at the row's one measured point: ${formatSpeedup(speedups[0] ?? gain)}`
                : `Speedup at each point: ${formatSpeedup(Math.min(...speedups))} to ${formatSpeedup(Math.max(...speedups))}`
            }
            caption={
              single
                ? `Base against this branch's ${entry.unit} on ${entry.row}, median of 3 interleaved cold launches per side.`
                : `Each dot is this branch's ${entry.unit} over the base's at one point of ${entry.row}, the median of 3 interleaved launches per side. The bottom bar is the kit's row gain, the geometric mean over the points both sides fit. Hover a dot for both rates.`
            }
          >
            <SpeedupDots entry={entry} />
          </Figure>
          <Details
            summary={
              cpu
                ? "Show the kit's table: rates and every check"
                : "Show the kit's table: rates, peak memory and every check per point"
            }
          >
            <PointsTable entry={entry} />
          </Details>

          <SectionHead
            n={number("time")}
            id="time"
            title="Where the time goes"
            lead={
              launches.length
                ? `A launch is start-up followed by training steps. The kit scores the steps; a run also pays the start-up, so this page reports both. Over the row a whole launch runs ${formatSpeedup(launchGain(entry) ?? 1)} faster, from ${formatSpeedup(Math.min(...wholes))} to ${formatSpeedup(Math.max(...wholes))} by point, taking the median of three launches per side.${entry.anatomy?.length ? " The first figure opens up one of those launches at each point to show its phases, so its seconds differ a little from the medians." : ""}`
                : hasCpuPhases
                  ? "Whole-launch wall time versus the scored CPU clock, broken down stage by stage. Click any stage below to inspect exact seconds, per-stage speedup, share of total savings, and mechanism."
                  : "The phases of one measured run, base against this branch."
            }
          />
          {entry.anatomy?.length ? (
            <Figure
              n={fig()}
              wide
              title={entry.anatomyTitle ?? "One launch, phase by phase"}
              caption={entry.anatomyCaption}
            >
              <LaunchAnatomy anatomy={entry.anatomy} />
            </Figure>
          ) : null}
          {hasCpuPhases ? (
            <Figure
              n={fig()}
              label="Interactive stage explorer"
              title="Inside the kit clock: stage-by-stage breakdown"
              caption="Click any stage to compare base vs. branch seconds, per-stage speedup, share of total time saved, and engineering mechanism."
            >
              <CpuStageExplorer key={entry.slug} entry={entry} />
            </Figure>
          ) : null}
          {launches.length ? (
            <Figure
              n={fig()}
              wide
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
          {launches.length ? (
            <Figure
              n={fig()}
              label="Interactive Amdahl calculator"
              title="Project end-to-end wall time at any training run length"
              caption="Select any measured point and drag the logarithmic step slider to see how start-up dominates short runs while steady step speed dominates long runs. Projected from measured median start-up + steady step throughput; measured ref-row totals are pinned above."
            >
              <AmdahlRunCalculator key={entry.slug} entry={entry} />
            </Figure>
          ) : null}
          {!entry.anatomy?.length && !launches.length && !hasCpuPhases ? (
            <Figure
              n={fig()}
              title="Phase times, base against this branch"
              caption={entry.phaseBasis}
            >
              <PhaseBarChart entry={entry} />
            </Figure>
          ) : null}
          <Details
            summary={`Show the exact seconds per phase${launches.length ? " and per point" : " (with phase chart)"}`}
          >
            <PhaseTable entry={entry} />
            <PhaseNotes entry={entry} />
            {launches.length ? <LaunchTable entry={entry} /> : null}
          </Details>

          <SectionHead
            n={number("how")}
            id="how"
            title="How it works"
            lead={
              detailed
                ? `${entry.changes.length} changes, each aimed at one cost of the base run. ${entry.diagram ? "The drawing shows where each acts (click a numbered box to jump to its card); below it, each change says" : "Each one says"} what it costs on the base, what changed, what it does to the numbers and what it measured.`
                : `${entry.changes.length} changes, each aimed at one cost of the base run. ${cpu ? "None of them changes the output; the correctness checks below confirm it." : ""}`
            }
          />
          {entry.diagram ? (
            <Figure n={fig()} wide title="Where each change acts" caption={entry.diagramCaption}>
              <Diagram kind={entry.diagram} />
            </Figure>
          ) : null}
          {entry.changes.map((change, index) => (
            <ChangeCard key={change.what} change={change} index={index} />
          ))}
          {entry.extras?.length ? (
            <>
              <h3>Also on this branch</h3>
              <BulletList items={entry.extras} />
            </>
          ) : null}

          {entry.ladder ? (
            <>
              <SectionHead
                n={number("built")}
                id="built"
                title="How the gain was built"
                lead="Each stage below is a full kit row, measured as the branch grew. The gains multiply: each bar is the factor its stage added over the one before."
              />
              <Figure
                n={fig()}
                wide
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
            </>
          ) : null}

          {!entry.ladder && entry.history ? (
            <>
              <SectionHead
                n={number("built")}
                id="built"
                title="How the gain was built"
                lead={entry.history.lead}
              />
              <DataTable
                columns={entry.history.columns}
                rows={entry.history.rows.map((cells, idx) => ({
                  cells,
                  ours: idx === (entry.history?.rows.length ?? 0) - 1,
                }))}
                caption={entry.history.caption}
              />
            </>
          ) : null}

          {hasPlan ? (
            <>
              <SectionHead
                n={number("memory")}
                id="memory"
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
                caption={`Peak allocated GiB per point, both sides. The right column is how many of the ${totalLayers} layers the checkpointing plan kept out of a checkpoint on this branch; the base keeps none.${entry.memoryBudget ? ` The dashed line is the plan's budget, about ${entry.memoryBudget} GiB.` : ""}`}
              >
                <MemoryDumbbell entry={entry} budget={entry.memoryBudget} />
              </Figure>
            </>
          ) : null}

          <SectionHead
            n={number("correctness")}
            id="correctness"
            title="Correctness"
            lead={
              cpu
                ? "Speed counts only if the output is the same. This row trains nothing, so there are no losses to compare: the bake must write the same token ids, batch digests and packed output as the base on every repeat, and the point fails if any check fails."
                : "Speed counts only if the model trains the same. The kit runs both sides on the same batches, checks every repeat's losses against the base's, and fails the point if one leaves its band."
            }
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
            <Details summary="Show the step-1 and mean loss at every point">
              <NumericsTable rows={entry.numerics} />
              {entry.numericsNote ? (
                <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                  {renderInlineCode(entry.numericsNote)}
                </p>
              ) : null}
            </Details>
          ) : null}
          <Callout title="Differences from the base">
            <ul className="list-prose">
              {entry.differences.map((d) => (
                <li key={d}>{renderInlineCode(d)}</li>
              ))}
            </ul>
          </Callout>

          {entry.headroom?.length || entry.dropped?.length ? (
            <>
              <SectionHead n={number("headroom")} id="headroom" title="What is left" />
              {entry.headroom?.length ? <BulletList items={entry.headroom} /> : null}
              {entry.dropped?.length ? (
                <>
                  <h3>Tried and dropped</h3>
                  <BulletList items={entry.dropped} />
                </>
              ) : null}
            </>
          ) : null}

          <SectionHead n={number("reproduce")} id="reproduce" title="Reproduce it" />
          <HaloCommandBuilder key={entry.slug} entry={entry} />
          <h3>Verbatim manifest commands</h3>
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? <p>{renderInlineCode(entry.reproduceNote)}</p> : null}
          <p className="text-[14px] text-muted-foreground">
            Branch <code>{entry.branch}</code> against base <code>{entry.baseRef}</code>.
          </p>

          <SectionHead n={number("appendix")} id="appendix" title="Setup, terms and limits" />
          <h3>How it was measured</h3>
          <KeyValueGrid items={setup} />
          {entry.glossary?.length ? (
            <>
              <h3>Terms</h3>
              <KeyValueGrid
                items={entry.glossary.map((g) => ({ label: g.term, value: g.meaning }))}
              />
            </>
          ) : null}
          <h3>Platforms used</h3>
          <KeyValueGrid
            items={entry.platforms.map((platform) => ({
              label: platform.name,
              value: platform.use,
            }))}
          />
          <h3>What it builds on</h3>
          <BulletList items={entry.buildsOn} />
          <h3>Limits</h3>
          <BulletList items={entry.limits} />
        </div>

        <ArticleFoot slug={entry.slug} />
      </article>
    </div>
  );
}
