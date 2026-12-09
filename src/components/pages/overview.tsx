import { Link } from "@tanstack/react-router";

import { Callout } from "@/components/section";
import { entryCards, ftEntries, optEntries, overview } from "@/data/entries";

const categoryLabel: Record<string, string> = {
  tokenization: "Tokenization",
  "data-processing": "Data processing",
  "sft-step-time": "Training step",
  other: "Training step and start-up",
  "sft, LoRA": "Fine-tune",
};

function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-primary">
      {categoryLabel[children] ?? children}
    </span>
  );
}

function ArchiveRow({ card }: { card: (typeof entryCards)[number] }) {
  return (
    <li>
      <Link
        to="/$slug"
        params={{ slug: card.slug }}
        className="group grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-b border-border py-6 transition-colors"
      >
        <div className="min-w-0 space-y-2">
          <Tag>{card.category ?? "optimization"}</Tag>
          <h3 className="display text-[1.5rem] leading-snug transition-colors group-hover:text-primary">
            {card.name}
          </h3>
          <p className="max-w-[56ch] text-[0.9375rem] leading-relaxed text-prose">{card.what}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{card.row}</p>
        </div>
        <div className="text-right">
          <p className="display num text-[2rem] leading-none text-foreground sm:text-[2.5rem]">
            {card.headline}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {card.track === "optimization" ? "row gain" : "after training"}
          </p>
        </div>
      </Link>
    </li>
  );
}

function FeaturedCard({ entry }: { entry: (typeof optEntries)[number] }) {
  const kpis = entry.kpis ?? [];
  return (
    <Link
      to="/$slug"
      params={{ slug: entry.slug }}
      className="lift soft-panel group flex min-w-0 flex-col p-7 sm:p-9"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Tag>{entry.category}</Tag>
        <span className="text-xs text-muted-foreground">{entry.hardware}</span>
      </div>
      <h3 className="display mt-4 text-[1.625rem] leading-[1.2] transition-colors group-hover:text-primary sm:text-[1.875rem]">
        {entry.title}
      </h3>
      <p className="mt-3 text-[0.9875rem] leading-[1.75] text-prose">{entry.summary}</p>
      <dl className="mt-auto grid grid-cols-2 gap-6 pt-8">
        {kpis.slice(0, 2).map((kpi, i) => (
          <div key={kpi.label}>
            <dt className="kicker">{kpi.label}</dt>
            <dd
              className={`display num mt-1 text-[2.5rem] leading-none ${i === 0 ? "text-primary" : "text-foreground"}`}
            >
              {kpi.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-7 text-sm font-medium text-foreground">
        Read the writeup{" "}
        <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">
          →
        </span>
      </p>
    </Link>
  );
}

export function OverviewPage() {
  const optimization = entryCards.filter((card) => card.track === "optimization");
  const postTraining = entryCards.filter((card) => card.track === "post-training");
  const featured = optEntries.filter((entry) => entry.kpis?.length);

  return (
    <div className="overview-report animate-fade-in space-y-24 md:space-y-32">
      <header className="max-w-[48rem] space-y-7">
        <p className="kicker">White Circle Halo competition · December 2026</p>
        <h1 className="display text-[2.75rem] leading-[1.05] sm:text-[4rem]">{overview.title}</h1>
        <p className="lede">{overview.standfirst}</p>
        <dl className="grid grid-cols-2 gap-6 border-t border-border pt-7 sm:grid-cols-4">
          {overview.stats.map((stat) => (
            <div key={stat.label}>
              <dt className="kicker">{stat.label}</dt>
              <dd
                className={
                  /^[0-9]+$/.test(stat.value)
                    ? "display num mt-1 text-[2rem] leading-none"
                    : "mt-2 font-mono text-[0.9375rem]"
                }
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="space-y-4">
          <p className="kicker">Start here</p>
          <h2 className="display text-[2rem] leading-tight">What these pages measure</h2>
          <div className="reading space-y-4">
            {overview.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
          </div>
        </div>
        <Callout tone="note" title="How to read the numbers" className="self-start">
          <ul className="space-y-2.5">
            <li>
              <strong className="font-semibold text-foreground">2.00x</strong> means the same work
              takes half the time. Each speedup compares our branch with the unchanged base code,
              run side by side in the same job.
            </li>
            <li>
              <strong className="font-semibold text-foreground">Row gain</strong> is the
              competition's score: the speedups at each measured point of a reference workload,
              combined with a geometric mean.
            </li>
            <li>
              <strong className="font-semibold text-foreground">65.7%</strong> or{" "}
              <strong className="font-semibold text-foreground">0.778</strong> on a post-training
              entry is the trained model's score on held-out items a program checks; the base
              model's score is on each page.
            </li>
          </ul>
        </Callout>
      </section>

      <section className="space-y-8">
        <div className="space-y-2">
          <p className="kicker">Featured</p>
          <h2 className="display text-[2rem] leading-tight">The two GPU writeups</h2>
          <p className="reading max-w-[60ch]">
            The longest pages: where the time goes in a launch, every change and what it measured,
            and how we checked the model still trains the same.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {featured.map((entry) => (
            <FeaturedCard key={entry.slug} entry={entry} />
          ))}
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <div className="space-y-2 lg:sticky lg:top-28 lg:self-start">
          <p className="kicker">Post-training</p>
          <h2 className="display text-[2rem] leading-tight">Teaching a model a task</h2>
          <p className="text-[0.9375rem] leading-relaxed text-prose">
            {postTraining.length} fine-tunes, each scored on answers a program can check.
          </p>
        </div>
        <ul className="border-t border-border">
          {postTraining.map((card) => (
            <ArchiveRow key={card.slug} card={card} />
          ))}
        </ul>
      </section>

      <section className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <div className="space-y-2 lg:sticky lg:top-28 lg:self-start">
          <p className="kicker">Optimization</p>
          <h2 className="display text-[2rem] leading-tight">Making Halo faster</h2>
          <p className="text-[0.9375rem] leading-relaxed text-prose">
            {optimization.length} entries, each measured against base{" "}
            <span className="font-mono text-[0.8125rem]">
              {optEntries[0]?.baseRef ?? "f08583f6"}
            </span>{" "}
            on one H200 or 16 pinned CPUs. {optEntries.length + ftEntries.length} writeups in all.
          </p>
        </div>
        <ul className="border-t border-border">
          {optimization.map((card) => (
            <ArchiveRow key={card.slug} card={card} />
          ))}
        </ul>
      </section>
    </div>
  );
}
