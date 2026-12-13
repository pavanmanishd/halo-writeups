import { ExternalLink } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ArticleFoot, ReadProgress } from "@/components/article";
import { CodeBlock, CommandList } from "@/components/code-block";
import { ReportTooltip, Swatches } from "@/components/opt/charts";
import { ContentsRail, Figure, KpiStrip, Toc } from "@/components/opt/figures";
import {
  BulletList,
  Callout,
  DataTable,
  KeyValueGrid,
  Prose,
  SectionHead,
  type KpiItem,
} from "@/components/section";
import { BytecodeVerifierExplorer } from "@/components/showcase/bytecode-verifier-explorer";
import { GameWitnessSimulator } from "@/components/showcase/game-witness-simulator";
import { GeneralCheckDrawer } from "@/components/showcase/general-check-drawer";
import { ftHfKpis } from "@/data/ft-hf";
import { ftMistralKpis } from "@/data/ft-mistral";
import type { FtEntry } from "@/data/types";
import { renderInlineCode } from "@/lib/format";

const TASK_SECTION_TITLES = new Set(["The task", "How an answer is graded"]);
const RESULTS_SECTION_TITLES = new Set(["How the eval was run", "Where it fails"]);
const DATA_SECTION_TITLES = new Set(["How the corpus was built", "How the items are made"]);

function resolveKpis(entry: FtEntry): KpiItem[] {
  if (entry.slug === "ft-mistral") {
    return ftMistralKpis.map((item) => ({ ...item }));
  }
  if (entry.slug === "ft-hf") {
    return ftHfKpis.map((item) => ({ ...item }));
  }
  return [
    {
      value: `${entry.headline.before} → ${entry.headline.after}`,
      label: entry.headline.metric,
    },
    ...entry.secondary.map((item) => ({
      value: `${item.base} → ${item.ours}`,
      label: item.label,
    })),
  ];
}

function BucketChart({ entry }: { entry: FtEntry }) {
  const isPct = entry.buckets.unit === "%";
  const data = entry.buckets.rows.map((row) => ({
    label: row.label,
    base: row.base,
    ours: row.ours,
  }));
  const allBaseZero = data.every((row) => row.base === 0);

  const formatVal = (val: number) => (isPct ? `${val.toFixed(1)}%` : val.toFixed(3));
  const formatTick = (val: number) => (isPct ? `${val}%` : val.toFixed(2));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Swatches
          items={[
            { label: "Base", color: "var(--chart-2)" },
            { label: "Ours (+LoRA)", color: "var(--chart-1)" },
          ]}
        />
        {allBaseZero ? (
          <span className="font-mono text-[11px] text-ink-2">
            Base model scores {isPct ? "0.0%" : "0.000"} across all {data.length} rows
          </span>
        ) : null}
      </div>

      <div
        role="img"
        aria-label={`${entry.buckets.title}, base against this adapter.`}
        style={{ height: Math.max(185, data.length * 42 + 44) }}
        className="w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 18, bottom: 4, left: 0 }}
            barGap={3}
          >
            <CartesianGrid horizontal={false} stroke="var(--track-grid)" />
            <XAxis
              type="number"
              domain={isPct ? [0, 100] : [0, 1]}
              ticks={isPct ? [0, 25, 50, 75, 100] : [0, 0.25, 0.5, 0.75, 1]}
              tickFormatter={formatTick}
              tick={{ fontSize: 11, fill: "var(--ink-2)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={isPct ? 156 : 84}
              tick={{ fontSize: 11.5, fill: "var(--ink-2)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--hover)" }}
              content={
                <ReportTooltip
                  nameFormatter={(name) => (name === "base" ? "Base" : "Ours (+LoRA)")}
                  valueFormatter={(value) => formatVal(Number(value))}
                />
              }
            />
            <Bar
              dataKey="base"
              fill="var(--chart-2)"
              radius={[0, 3, 3, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="ours"
              fill="var(--chart-1)"
              radius={[0, 3, 3, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ExtraSubSection({ section }: { section: FtEntry["extraSections"][number] }) {
  return (
    <div>
      <h3>{renderInlineCode(section.title)}</h3>
      <Prose>{section.paragraphs}</Prose>
      {section.table ? (
        <DataTable
          columns={section.table.columns}
          rows={section.table.rows}
          caption={section.table.caption}
        />
      ) : null}
    </div>
  );
}

export function FtEntryPage({ entry }: { entry: FtEntry }) {
  const hasInteractiveDemo = entry.slug === "ft-hf" || entry.slug === "ft-mistral";
  const hasGeneralDrawer = entry.slug === "ft-hf" || entry.slug === "ft-mistral";

  const taskSections = entry.extraSections.filter((s) => TASK_SECTION_TITLES.has(s.title));
  const resultsExtraSections = entry.extraSections.filter((s) =>
    RESULTS_SECTION_TITLES.has(s.title),
  );
  const dataExtraSections = entry.extraSections.filter((s) => DATA_SECTION_TITLES.has(s.title));
  const methodExtraSections = entry.extraSections.filter(
    (s) =>
      !TASK_SECTION_TITLES.has(s.title) &&
      !RESULTS_SECTION_TITLES.has(s.title) &&
      !DATA_SECTION_TITLES.has(s.title),
  );

  const sections = [
    { id: "in-short", label: "In short", show: true },
    { id: "interactive-demo", label: "Interactive demo", show: hasInteractiveDemo },
    { id: "task-verifier", label: "The task & verifier", show: taskSections.length > 0 },
    { id: "results-comparison", label: "Results & comparison", show: true },
    { id: "general-capability", label: "General capability", show: Boolean(entry.generalCheck) },
    { id: "worked-example", label: "Worked example", show: Boolean(entry.example) },
    { id: "dataset-method", label: "Dataset & training method", show: true },
    { id: "honest-limits", label: "Honest limits", show: entry.limits.length > 0 },
    { id: "reproduce-appendix", label: "Reproduce & appendix", show: true },
  ].filter((section) => section.show);

  const number = (id: string) => sections.findIndex((section) => section.id === id) + 1;
  let figure = 0;
  const fig = () => ++figure;

  const kpis = resolveKpis(entry);
  const totalGeneralPrompts =
    entry.generalCheck?.areas?.reduce((sum, area) => sum + area.prompts, 0) ?? 30;

  return (
    <div className="has-rail">
      <ReadProgress />
      <ContentsRail items={sections} />
      <article className="col">
        <header className="article-head enter">
          <h1>{entry.title}</h1>
          <p className="meta">
            <span>Post-training, LoRA fine-tune</span>
            <span>
              {entry.baseModel}
              {entry.baseModelRevision ? ` @ ${entry.baseModelRevision}` : ""}
            </span>
            <span>Team lead: @pavanmanishd</span>
          </p>
          <p className="lede">{renderInlineCode(entry.summary)}</p>

          {/* Compact Artifact Strip */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs text-muted-foreground">
            <a
              href={entry.model.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-foreground underline decoration-edge underline-offset-4 transition-colors hover:decoration-foreground"
            >
              <span>Adapter: {entry.model.label}</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </a>
            <a
              href={entry.dataset.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-foreground underline decoration-edge underline-offset-4 transition-colors hover:decoration-foreground"
            >
              <span>Dataset: {entry.dataset.label}</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </a>
            <span>
              Code: <code className="text-foreground">{entry.code}</code>
            </span>
          </div>

          <KpiStrip items={kpis} />
        </header>

        <div className="article enter" style={{ ["--i" as string]: 1 }}>
          <Toc items={sections} />

          {/* 1. In short */}
          <SectionHead n={number("in-short")} id="in-short" title="In short" />
          {entry.plainWords?.length ? (
            <Callout title="In plain words">
              {entry.plainWords.map((p) => (
                <p key={p}>{renderInlineCode(p)}</p>
              ))}
            </Callout>
          ) : null}
          <BulletList items={entry.results} />

          {/* 2. Interactive demo */}
          {hasInteractiveDemo ? (
            <>
              <SectionHead
                n={number("interactive-demo")}
                id="interactive-demo"
                title="Interactive demo"
              />
              {entry.slug === "ft-hf" ? (
                <Figure
                  wide
                  n={fig()}
                  label="Live client-side two-build simulator · 100% real held-out eval_0 items"
                  title="Playable game-patch regression witness simulator"
                  caption="Step through verbatim Base vs. Tuned LoRA outputs across 8 real held-out items spanning all six mechanics, unseen spiral maps, a certified `none` item, and an honest miss — or switch to Playtest Yourself to solve the two builds live with keyboard or D-pad controls."
                >
                  <GameWitnessSimulator />
                </Figure>
              ) : (
                <Figure
                  wide
                  n={fig()}
                  label="Verified CPython 3.12 eval explorer · 6 models × 2 splits × 8 verifier checks"
                  title="9-model failure-mode explorer and interactive opcode cross-highlighter"
                  caption="Compare all 6 evaluated models across held-out PyPI (99 functions) and unseen fresh repos (88 functions) by instruction-length bucket and CPython verifier failure kind, then inspect how `verifier.py` checks 8 code-object properties with live Python-to-bytecode cross-highlighting."
                >
                  <BytecodeVerifierExplorer />
                </Figure>
              )}
            </>
          ) : null}

          {/* 3. The task & verifier */}
          {taskSections.length > 0 ? (
            <>
              <SectionHead
                n={number("task-verifier")}
                id="task-verifier"
                title="The task & verifier"
              />
              {taskSections.map((section) => (
                <ExtraSubSection key={section.title} section={section} />
              ))}
            </>
          ) : null}

          {/* 4. Results & comparison */}
          <SectionHead
            n={number("results-comparison")}
            id="results-comparison"
            title="Results & comparison"
          />
          <Figure n={fig()} title={entry.buckets.title} caption={entry.buckets.caption}>
            <BucketChart entry={entry} />
          </Figure>

          {entry.comparison ? (
            <>
              <h3>{renderInlineCode(entry.comparison.title)}</h3>
              <DataTable
                columns={entry.comparison.columns}
                rows={entry.comparison.rows}
                caption={entry.comparison.caption}
              />
            </>
          ) : null}

          {resultsExtraSections.map((section) => (
            <ExtraSubSection key={section.title} section={section} />
          ))}

          {/* 5. General capability */}
          {entry.generalCheck ? (
            <>
              <SectionHead
                n={number("general-capability")}
                id="general-capability"
                title="General capability"
              />
              <div className="scroll-x mb-4 overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      <th>Check</th>
                      <th>Covers</th>
                      <th className="text-right">Base</th>
                      <th className="text-right">Ours</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr data-ours="true" className="bg-yellow-dim">
                      <td className="whitespace-nowrap font-semibold text-foreground">
                        Overall ({totalGeneralPrompts} prompts)
                      </td>
                      <td className="whitespace-normal">{entry.generalCheck.items.join(", ")}</td>
                      <td className="num whitespace-nowrap text-right">
                        {entry.generalCheck.before.toFixed(3)}
                      </td>
                      <td className="num whitespace-nowrap text-right font-semibold text-foreground">
                        {entry.generalCheck.after.toFixed(3)}
                      </td>
                    </tr>
                    {entry.generalCheck.areas?.map((area) => (
                      <tr key={area.label}>
                        <td className="whitespace-nowrap pl-4">{area.label}</td>
                        <td className="whitespace-nowrap">
                          {area.prompts} prompt{area.prompts === 1 ? "" : "s"}
                        </td>
                        <td className="num whitespace-nowrap text-right">
                          {area.before.toFixed(3)}
                        </td>
                        <td className="num whitespace-nowrap text-right font-medium text-foreground">
                          {area.after.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>{renderInlineCode(entry.generalCheck.caption)}</p>
              {entry.generalCheck.note ? (
                <p className="text-[14px] text-muted-foreground">
                  {renderInlineCode(entry.generalCheck.note)}
                </p>
              ) : null}
              {hasGeneralDrawer ? <GeneralCheckDrawer slug={entry.slug} /> : null}
            </>
          ) : null}

          {/* 6. Worked example */}
          {entry.example ? (
            <>
              <SectionHead
                n={number("worked-example")}
                id="worked-example"
                title="Worked example"
              />
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="m-0">{renderInlineCode(entry.example.title)}</h3>
                {hasInteractiveDemo ? (
                  <a href="#interactive-demo" className="font-mono text-xs text-muted-foreground">
                    Inspect interactively above ↑
                  </a>
                ) : null}
              </div>
              <h4>{renderInlineCode(entry.example.inputLabel)}</h4>
              <CodeBlock
                code={entry.example.input}
                label={entry.slug === "ft-mistral" ? "CPython 3.12 bytecode" : "Prompt"}
                wrap={entry.slug === "ft-hf"}
                maxLines={36}
              />
              <h4>{renderInlineCode(entry.example.outputLabel)}</h4>
              <CodeBlock
                code={entry.example.output}
                label={entry.slug === "ft-mistral" ? "Python" : "Verified witness & replay trace"}
                wrap={entry.slug === "ft-hf"}
              />
            </>
          ) : null}

          {/* 7. Dataset & training method */}
          <SectionHead
            n={number("dataset-method")}
            id="dataset-method"
            title="Dataset & training method"
          />
          <h3>Training data &amp; splits</h3>
          <KeyValueGrid items={entry.data} />
          {dataExtraSections.map((section) => (
            <ExtraSubSection key={section.title} section={section} />
          ))}

          <h3>Training method</h3>
          <BulletList items={entry.method} />
          {methodExtraSections.map((section) => (
            <ExtraSubSection key={section.title} section={section} />
          ))}

          {/* 8. Honest limits */}
          {entry.limits.length > 0 ? (
            <>
              <SectionHead n={number("honest-limits")} id="honest-limits" title="Honest limits" />
              <BulletList items={entry.limits} />
            </>
          ) : null}

          {/* 9. Reproduce & appendix */}
          <SectionHead
            n={number("reproduce-appendix")}
            id="reproduce-appendix"
            title="Reproduce & appendix"
          />
          <h3>Reproduce commands</h3>
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? <p>{renderInlineCode(entry.reproduceNote)}</p> : null}

          <h3>Artifacts &amp; team</h3>
          <div className="scroll-x mb-8">
            <table>
              <tbody>
                <tr>
                  <th scope="row" className="w-[11rem] pr-4 align-top font-medium text-foreground">
                    Adapter
                  </th>
                  <td className="whitespace-normal">
                    <a href={entry.model.href} target="_blank" rel="noreferrer">
                      {entry.model.label}
                    </a>
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="w-[11rem] pr-4 align-top font-medium text-foreground">
                    Dataset
                  </th>
                  <td className="whitespace-normal">
                    <a href={entry.dataset.href} target="_blank" rel="noreferrer">
                      {entry.dataset.label}
                    </a>
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="w-[11rem] pr-4 align-top font-medium text-foreground">
                    Base model
                  </th>
                  <td className="whitespace-normal">
                    <code>
                      {entry.baseModel}
                      {entry.baseModelRevision ? ` @ ${entry.baseModelRevision}` : ""}
                    </code>
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="w-[11rem] pr-4 align-top font-medium text-foreground">
                    Code
                  </th>
                  <td className="whitespace-normal">
                    <code>{entry.code}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="w-[11rem] pr-4 align-top font-medium text-foreground">
                    Team lead
                  </th>
                  <td className="whitespace-normal">@pavanmanishd</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3>Platforms used</h3>
          <KeyValueGrid
            items={entry.platforms.map((platform) => ({
              label: platform.name,
              value: platform.use,
            }))}
          />

          <h3>Third-party materials</h3>
          <BulletList items={entry.thirdParty} />
        </div>

        <ArticleFoot slug={entry.slug} />
      </article>
    </div>
  );
}
