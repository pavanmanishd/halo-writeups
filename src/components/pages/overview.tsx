import { Link } from "@tanstack/react-router";

import { Badge } from "@/components/ui/badge";
import { entryCards, ftEntries, optEntries, overview, rowGain } from "@/data/entries";
import { formatSpeedup } from "@/lib/format";

function EntryCard({ card }: { card: (typeof entryCards)[number] }) {
  return (
    <Link
      to="/$slug"
      params={{ slug: card.slug }}
      className="group min-w-0 rounded-lg border border-border bg-card p-5 transition-colors motion-reduce:transition-none hover:border-primary/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div>
          <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
            {card.track === "optimization" ? (card.category ?? "optimization") : "post-training"}
          </p>
          <h3 className="mt-1 text-base font-semibold leading-tight group-hover:text-primary">
            {card.name}
          </h3>
        </div>
        <p className="num shrink-0 text-2xl font-semibold leading-none tracking-normal">
          {card.headline}
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{card.what}</p>
      <p className="mt-3 truncate font-mono text-2xs text-muted-foreground">{card.row}</p>
    </Link>
  );
}

function FeaturedCard({ entry }: { entry: (typeof optEntries)[number] }) {
  const kpis = entry.kpis ?? [];
  return (
    <Link
      to="/$slug"
      params={{ slug: entry.slug }}
      className="group flex min-w-0 flex-col rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary/60"
    >
      <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
        {entry.category} · {entry.hardware}
      </p>
      <h3 className="mt-2 text-balance text-lg font-semibold leading-snug group-hover:text-primary">
        {entry.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{entry.summary}</p>
      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4">
        {kpis.slice(0, 2).map((kpi, i) => (
          <div key={kpi.label}>
            <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              {kpi.label}
            </dt>
            <dd
              className={`num mt-1 text-3xl font-semibold leading-none tracking-normal ${i === 0 ? "text-primary" : ""}`}
            >
              {kpi.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm font-medium text-primary">Read the writeup →</p>
    </Link>
  );
}

export function OverviewPage() {
  const optimization = entryCards.filter((card) => card.track === "optimization");
  const postTraining = entryCards.filter((card) => card.track === "post-training");

  return (
    <div className="overview-report animate-fade-in space-y-14 md:space-y-16">
      <header className="space-y-6">
        <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
          White Circle Halo competition
        </p>
        <h1 className="max-w-[24ch] text-4xl font-semibold tracking-normal md:text-5xl">
          {overview.title}
        </h1>
        <p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
          {overview.standfirst}
        </p>
        <dl className="grid grid-cols-2 gap-4 border-y border-border py-4 sm:grid-cols-4">
          {overview.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-0.5">
              <dt className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                {stat.label}
              </dt>
              <dd className="num font-mono text-sm">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <div className="max-w-[68ch] space-y-3">
          {overview.paragraphs.map((paragraph) => (
            <p
              key={paragraph.slice(0, 40)}
              className="text-sm leading-relaxed text-muted-foreground"
            >
              {paragraph}
            </p>
          ))}
        </div>
      </header>

      <section className="space-y-4">
        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
          <h2 className="text-lg font-semibold tracking-normal md:text-xl">
            GPU training-step entries
          </h2>
          <p className="text-xs text-muted-foreground">
            full writeups with phases, ablations and correctness
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {optEntries
            .filter((entry) => entry.kpis?.length)
            .map((entry) => (
              <FeaturedCard key={entry.slug} entry={entry} />
            ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
          <h2 className="text-lg font-semibold tracking-normal md:text-xl">Post-training</h2>
          <p className="text-xs text-muted-foreground">
            {postTraining.length} entries · a fine-tune, measured on answers a program can check
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {postTraining.map((card) => (
            <EntryCard key={card.slug} card={card} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
          <h2 className="text-lg font-semibold tracking-normal md:text-xl">Optimization</h2>
          <p className="text-xs text-muted-foreground">
            {optimization.length} entries · the kit's row gain on each reference row
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {optimization.map((card) => (
            <EntryCard key={card.slug} card={card} />
          ))}
        </div>
      </section>

      <section className="space-y-4 border-t border-border pt-8">
        <h2 className="text-lg font-semibold tracking-normal">How a page reads</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              End to end
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              The base launch's seconds divided by ours, over the phases the kit times. A phase that
              was not measured is shown as 1.00x rather than estimated.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              Row speedup
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              The kit's own gain: the geometric mean of the per-point speedups over the points both
              sides fit, with each check passing on every repeat.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
              Repro
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Every page names the branch, the base commit and the exact commands. The same commands
              on a checkout of the base reproduce its side.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-8">
        <h2 className="text-lg font-semibold tracking-normal">At a glance</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-4 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Entry
                </th>
                <th className="py-2 pr-4 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Track
                </th>
                <th className="py-2 pr-4 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Category
                </th>
                <th className="py-2 text-right text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Headline
                </th>
              </tr>
            </thead>
            <tbody>
              {entryCards.map((card) => (
                <tr key={card.slug} className="border-b border-border">
                  <td className="py-2 pr-4">
                    <Link className="hover:text-primary" to="/$slug" params={{ slug: card.slug }}>
                      {card.name}
                    </Link>
                  </td>
                  <td className="py-2 pr-4 text-muted-foreground">
                    {card.track === "optimization" ? "optimization" : "post-training"}
                  </td>
                  <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">
                    {card.category ?? "sft, LoRA"}
                  </td>
                  <td className="num py-2 text-right font-medium">{card.headline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex flex-wrap items-center gap-2 pt-2 text-xs text-muted-foreground">
          <Badge variant="outline">{optEntries.length + ftEntries.length} writeups</Badge>
          <span>
            Rows measured against base {optEntries[0]?.baseRef ?? "f08583f6"} on one H200 or 16
            pinned CPUs. Best row gain{" "}
            {formatSpeedup(Math.max(...optEntries.map((entry) => rowGain(entry))))}.
          </span>
        </p>
      </section>
    </div>
  );
}
