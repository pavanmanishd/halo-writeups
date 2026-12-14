import { Link } from "@tanstack/react-router";
import { ArrowRight, Binary, Gamepad2, Terminal } from "lucide-react";

import { BenchmarkWorkbench } from "@/components/showcase/benchmark-workbench";
import { entryCards, overview } from "@/data/entries";
import { TEAM_LEAD, WRITEUPS_REPO_URL } from "@/data/shared";
import { renderInlineCode } from "@/lib/format";

interface HeadlineMetric {
  slug: string;
  before?: string | undefined;
  value: string;
  label: string;
  detail: string;
  key?: boolean | undefined;
}

const headlineMetrics: HeadlineMetric[] = [
  {
    slug: "opt-mistral",
    value: "79.01×",
    label: "Mistral Small 4 data processing",
    detail: "1,410.9 → 111,482.7 rows/s · 16 CPUs",
    key: true,
  },
  {
    slug: "opt-hf",
    value: "3.54×",
    label: "Qwen3-4B offline GRPO",
    detail: "7.26 → 25.7 samples/s · 1× H200",
  },
  {
    slug: "ft-mistral",
    before: "9.1%",
    value: "70.7%",
    label: "Python 3.12 bytecode decompile",
    detail: "Ministral-3-8B · 3 seeds · +6.7 pp general",
  },
  {
    slug: "ft-hf",
    before: "0.0%",
    value: "77.8%",
    label: "Game patch regression witness",
    detail: "Qwen3-4B · 3 seeds · 0 regressions",
  },
];

const interactiveTools = [
  {
    slug: "ft-hf",
    title: "Game simulator",
    route: "/ft-hf",
    description:
      "Replay Base vs. Tuned on two builds across 8 held-out items, or playtest live with arrow keys.",
    icon: Gamepad2,
  },
  {
    slug: "ft-mistral",
    title: "Bytecode verifier",
    route: "/ft-mistral",
    description:
      "Cross-highlight Python source to CPython 3.12 opcodes and compare 6 models by failure kind.",
    icon: Binary,
  },
  {
    slug: "opt-hf",
    title: "Repro & phase tools",
    route: "/opt-hf",
    description:
      "Stage waterfalls, run-length Amdahl projections, and copyable `HALO_*` flag command builders.",
    icon: Terminal,
  },
] as const;

const inlineCodeStyle =
  "[&_code]:rounded [&_code]:bg-[var(--raised)] [&_code]:px-1.5 [&_code]:py-[1px] [&_code]:font-mono [&_code]:text-[0.84em] [&_code]:text-[var(--code-ink)]";

export function OverviewPage() {
  return (
    <div className="home">
      {/* Quiet Editorial Intro */}
      <div className="col">
        <header className="enter pt-11 pb-6 sm:pt-16 sm:pb-8" style={{ ["--i" as string]: 0 }}>
          <h1 className="m-0 text-[1.625rem] font-semibold leading-[1.25] tracking-[-0.025em] text-[var(--fg)] sm:text-[1.875rem]">
            Halo competition writeups
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--muted-text)]">
            White Circle Halo · {entryCards.length} verified entries · Team lead {TEAM_LEAD}
          </p>
          <p className="mt-5 text-[15.5px] leading-[1.7] text-[var(--text)]">
            {overview.standfirst}
          </p>
        </header>
      </div>

      {/* Headline 4-Track Hairline Metric Strip & Interactive Tools Row */}
      <section
        aria-label="Headline verified results and interactive tools"
        className="wide enter space-y-3"
        style={{ ["--i" as string]: 1 }}
      >
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--line)] md:grid-cols-4">
          {headlineMetrics.map((metric) => (
            <Link
              key={metric.slug}
              to="/$slug"
              params={{ slug: metric.slug }}
              className="group flex min-w-0 flex-col justify-between gap-3 bg-[var(--slab)] p-4 no-underline transition-colors hover:bg-[var(--hover)]"
            >
              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0">
                    {metric.before ? (
                      <span className="num block font-mono text-[11.5px] leading-tight text-[var(--muted-text)]">
                        {metric.before} →
                      </span>
                    ) : null}
                    <span
                      className={`num block font-mono text-[1.25rem] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[1.4rem] ${
                        metric.key ? "text-[var(--yellow)]" : "text-[var(--fg)]"
                      }`}
                    >
                      {metric.value}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--muted-text)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-[var(--fg)] group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-2 text-[13px] font-medium leading-[1.35] text-[var(--fg)]">
                  {metric.label}
                </div>
              </div>
              <div className="text-[12px] leading-[1.4] text-[var(--muted-text)]">
                {metric.detail}
              </div>
            </Link>
          ))}
        </div>

        {/* Quiet 3-Column Interactive Showcase Strip */}
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--line)] md:grid-cols-3">
          {interactiveTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.slug}
                to="/$slug"
                params={{ slug: tool.slug }}
                className="group flex min-w-0 items-start justify-between gap-3 bg-[var(--bg)] px-4 py-3.5 no-underline transition-colors hover:bg-[var(--slab)]"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Icon
                      className="h-3.5 w-3.5 shrink-0 text-[var(--muted-text)] transition-colors group-hover:text-[var(--fg)]"
                      aria-hidden="true"
                    />
                    <span className="text-[13.5px] font-medium text-[var(--fg)]">{tool.title}</span>
                    <span className="font-mono text-[11px] text-[var(--muted-text)]">
                      {tool.route}
                    </span>
                  </div>
                  <p
                    className={`text-[12.5px] leading-[1.5] text-[var(--muted-text)] ${inlineCodeStyle}`}
                  >
                    {renderInlineCode(tool.description)}
                  </p>
                </div>
                <ArrowRight
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--muted-text)] transition-all group-hover:translate-x-0.5 group-hover:text-[var(--fg)]"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Interactive 9-Track Benchmark Comparison Workbench */}
      <section
        id="workbench"
        aria-labelledby="workbench-heading"
        className="wide enter mt-12 scroll-mt-20"
        style={{ ["--i" as string]: 2 }}
      >
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="workbench-heading">All nine writeups</h2>
          <p className="text-[13px] text-[var(--muted-text)]">
            Every figure comes from paired run logs. Expand{" "}
            <span className="font-medium text-[var(--fg)]">Quick proof</span> on any row for checks
            and commands.
          </p>
        </div>
        <BenchmarkWorkbench />
      </section>

      {/* Quiet Two-Column Editorial Notes */}
      <div
        className="wide enter mt-14 border-t border-[var(--line)] pt-8"
        style={{ ["--i" as string]: 3 }}
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
          <section aria-labelledby="measurement-contract-heading" className="prose">
            <h2 id="measurement-contract-heading" className="mb-2.5">
              Measurement contract
            </h2>
            <p className={`text-[14px] leading-[1.7] text-[var(--text)] ${inlineCodeStyle}`}>
              {renderInlineCode(
                "Every optimization entry runs our branch and the unchanged Halo base commit side by side in one job via `compare.py run` (one discarded warm-up plus three interleaved repeats per side), scored by geometric mean across all fitted points with every kit check passing (identical batch digests and in-band losses on GPU; bit-identical content hashes on CPU). Every post-training entry reports deterministic program-checked accuracy across three seeds on held-out and fresh splits — graded by CPython 3.12 `compile()` code-object equality or exact two-build simulator replay with BFS ground truth — alongside fixed general-capability checks. Every measured point, noise margin, unrun stage, and regression (including our unshipped offline GRPO experiment on `ft-mistral`) is reported directly from archived logs.",
              )}
            </p>
          </section>

          <section aria-labelledby="about-site-heading" className="prose">
            <h2 id="about-site-heading" className="mb-2.5">
              About this site
            </h2>
            <p className={`text-[14px] leading-[1.7] text-[var(--text)] ${inlineCodeStyle}`}>
              {renderInlineCode(
                "Built with Lovable as a public, zero-sign-in static site. Every chart, game-physics replay, CPython 3.12 verifier check, Amdahl projection, and `HALO_*` command builder runs 100% client-side directly on archived Halo run artifacts — no backend dependencies and no mocked model outputs.",
              )}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px]">
              <a href={WRITEUPS_REPO_URL} target="_blank" rel="noreferrer">
                github.com/pavanmanishd/halo-writeups
              </a>
              <a href="https://github.com/whitecircle/halo" target="_blank" rel="noreferrer">
                whitecircle/halo
              </a>
              <a href="https://pavanmanishd.github.io/" target="_blank" rel="noreferrer">
                pavanmanishd.github.io
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
