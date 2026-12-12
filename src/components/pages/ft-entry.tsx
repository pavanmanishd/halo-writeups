import { ArticleFoot, ReadProgress } from "@/components/article";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CommandList } from "@/components/code-block";
import { ContentsRail, Figure, KpiStrip, Toc } from "@/components/opt/figures";
import { BulletList, Callout, KeyValueGrid, SectionHead } from "@/components/section";
import type { FtEntry } from "@/data/types";
import { cn } from "@/lib/utils";

function Headline({ entry }: { entry: FtEntry }) {
  const { before, after, metric } = entry.headline;
  return (
    <KpiStrip
      items={[
        {
          value: `${before} → ${after}`,
          label: metric,
          detail: "Base model, then after training.",
        },
        ...entry.secondary.map((item) => ({
          value: `${item.base} → ${item.ours}`,
          label: item.label,
          detail: "Base model, then after training.",
        })),
      ]}
    />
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
      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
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
    <>
      <div className="scroll-x mb-2 overflow-x-auto">
        <table>
          <thead>
            <tr>
              {columns.map((column, index) => (
                <th key={column} className={index === 0 ? undefined : "text-right"}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.cells.join("|")} className={cn(row.ours && "bg-yellow-dim")}>
                {row.cells.map((cell, index) => (
                  <td
                    key={`${row.cells[0]}-${index}`}
                    className={cn(
                      index === 0 ? "whitespace-nowrap pl-2" : "num whitespace-nowrap text-right",
                      row.ours && "font-semibold text-foreground",
                    )}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption ? (
        <p className="text-[14px] leading-[1.55] text-muted-foreground">{caption}</p>
      ) : null}
    </>
  );
}

export function FtEntryPage({ entry }: { entry: FtEntry }) {
  const sections = [
    { id: "summary", label: "In short", show: true },
    { id: "results", label: "Results", show: true },
    { id: "comparison", label: "How it compares", show: Boolean(entry.comparison) },
    { id: "general", label: "Did it forget anything", show: Boolean(entry.generalCheck) },
    { id: "data", label: "Data", show: true },
    { id: "example", label: "An example", show: Boolean(entry.example) },
    { id: "method", label: "Method", show: true },
    ...entry.extraSections.map((section, i) => ({
      id: `detail-${i + 1}`,
      label: section.title,
      show: true,
    })),
    { id: "reproduce", label: "Reproduce", show: true },
    { id: "appendix", label: "Platforms, credit, limits", show: true },
  ].filter((section) => section.show);
  const number = (id: string) => sections.findIndex((section) => section.id === id) + 1;
  let figure = 0;
  const fig = () => ++figure;

  return (
    <div className="has-rail">
      <ReadProgress />
      <ContentsRail items={sections} />
      <article className="col">
        <header className="article-head enter">
          <h1>{entry.title}</h1>
          <p className="meta">
            <span>Post-training, LoRA fine-tune</span>
            <span>{entry.baseModel}</span>
            <span>Team lead: @pavanmanishd</span>
          </p>
          <p className="lede">{entry.summary}</p>
          <Headline entry={entry} />
        </header>

        <div className="article enter" style={{ ["--i" as string]: 1 }}>
          <Toc items={sections} />

          <SectionHead n={number("summary")} id="summary" title="In short" />
          {entry.plainWords?.length ? (
            <Callout title="In plain words">
              {entry.plainWords.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </Callout>
          ) : null}
          <BulletList items={entry.results} />
          <p className="text-[14px] text-muted-foreground">
            The trained adapter is <a href={entry.model.href}>{entry.model.label}</a> and the data
            is <a href={entry.dataset.href}>{entry.dataset.label}</a>, on top of{" "}
            <code>
              {entry.baseModel}
              {entry.baseModelRevision ? ` @ ${entry.baseModelRevision}` : ""}
            </code>
            .
          </p>

          <SectionHead n={number("results")} id="results" title="Results" />
          <Figure n={fig()} title={entry.buckets.title} caption={entry.buckets.caption}>
            <BucketChart entry={entry} />
          </Figure>

          {entry.comparison ? (
            <>
              <SectionHead
                n={number("comparison")}
                id="comparison"
                title={entry.comparison.title}
              />
              <DataTable
                columns={entry.comparison.columns}
                rows={entry.comparison.rows}
                caption={entry.comparison.caption}
              />
            </>
          ) : null}

          {entry.generalCheck ? (
            <>
              <SectionHead n={number("general")} id="general" title={entry.generalCheck.title} />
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
                    <tr>
                      <td className="whitespace-nowrap font-medium text-foreground">
                        {entry.generalCheck.areas?.reduce((sum, area) => sum + area.prompts, 0) ??
                          30}
                        -prompt general check
                      </td>
                      <td>{entry.generalCheck.items.join(", ")}</td>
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
                        <td>
                          {area.prompts} prompt{area.prompts === 1 ? "" : "s"}
                        </td>
                        <td className="num whitespace-nowrap text-right">
                          {area.before.toFixed(3)}
                        </td>
                        <td className="num whitespace-nowrap text-right">
                          {area.after.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>{entry.generalCheck.caption}</p>
              {entry.generalCheck.note ? (
                <p className="text-[14px] text-muted-foreground">{entry.generalCheck.note}</p>
              ) : null}
            </>
          ) : null}

          <SectionHead n={number("data")} id="data" title="Where the training data came from" />
          <KeyValueGrid items={entry.data} />

          {entry.example ? (
            <>
              <SectionHead n={number("example")} id="example" title={entry.example.title} />
              <h4>{entry.example.inputLabel}</h4>
              <div className="code-block">
                <pre>
                  <code>{entry.example.input}</code>
                </pre>
              </div>
              <h4>{entry.example.outputLabel}</h4>
              <div className="code-block">
                <pre>
                  <code>{entry.example.output}</code>
                </pre>
              </div>
            </>
          ) : null}

          <SectionHead n={number("method")} id="method" title="How we trained it" />
          <BulletList items={entry.method} />

          {entry.extraSections.map((section, i) => (
            <div key={section.title}>
              <SectionHead
                n={number(`detail-${i + 1}`)}
                id={`detail-${i + 1}`}
                title={section.title}
              />
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
              {section.table ? (
                <DataTable
                  columns={section.table.columns}
                  rows={section.table.rows}
                  caption={section.table.caption}
                />
              ) : null}
            </div>
          ))}

          <SectionHead n={number("reproduce")} id="reproduce" title="Reproduce it" />
          <CommandList commands={entry.reproduce} />
          {entry.reproduceNote ? <p>{entry.reproduceNote}</p> : null}
          <p className="text-[14px] text-muted-foreground">
            Code: <code>{entry.code}</code>
          </p>

          <SectionHead n={number("appendix")} id="appendix" title="Platforms, credit and limits" />
          <h3>Platforms used</h3>
          <KeyValueGrid
            items={entry.platforms.map((platform) => ({
              label: platform.name,
              value: platform.use,
            }))}
          />
          <h3>Third-party materials</h3>
          <BulletList items={entry.thirdParty} />
          <h3>Limits</h3>
          <BulletList items={entry.limits} />
        </div>

        <ArticleFoot slug={entry.slug} />
      </article>
    </div>
  );
}
