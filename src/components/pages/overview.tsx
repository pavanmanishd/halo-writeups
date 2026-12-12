import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Binary,
  ExternalLink,
  Gamepad2,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from "lucide-react";

import { KpiStrip, type KpiItem } from "@/components/section";
import { BenchmarkWorkbench } from "@/components/showcase/benchmark-workbench";
import { entryCards, overview } from "@/data/entries";
import { TEAM_LEAD, WRITEUPS_REPO_URL } from "@/data/shared";
import { renderInlineCode } from "@/lib/format";

const flagshipKpis: KpiItem[] = [
  {
    value: "35.43×",
    label: "Mistral Small 4 data processing",
    detail: "1,436.9 → 50,916.5 rows/s · 16 CPUs · original C11",
  },
  {
    value: "3.10×",
    label: "Qwen3-4B offline GRPO",
    detail: "6.96 → 21.6 samples/s · 1× H200 · 16–21 s faster start-up",
  },
  {
    value: "9.1% → 70.7%",
    label: "Python 3.12 bytecode decompile",
    detail: "Ministral-3-8B · 3 seeds · +6.7 pp general check",
  },
  {
    value: "0.0% → 77.8%",
    label: "Game patch regression witness",
    detail: "Qwen3-4B · 3 seeds · 0 semantic regressions",
  },
];

const interactiveLabs = [
  {
    slug: "ft-hf",
    label: "Game Simulator",
    meta: "/ft-hf",
    icon: Gamepad2,
  },
  {
    slug: "ft-mistral",
    label: "Bytecode Verifier",
    meta: "/ft-mistral",
    icon: Binary,
  },
  {
    slug: "opt-hf",
    label: "Opt Phase & Command Builders",
    meta: "/opt-hf",
    icon: Terminal,
  },
] as const;

const lovableCapabilities = [
  {
    title: "9-Track Benchmark Workbench",
    routeLabel: "Here on /",
    slug: null,
    description:
      "Filter optimization vs. post-training and GPU vs. 16-CPU tracks, sort by verified gain, and expand inline Quick proof drawers for checks and copyable commands.",
    icon: SlidersHorizontal,
  },
  {
    title: "Playable Game Regression Simulator",
    routeLabel: "/ft-hf",
    slug: "ft-hf",
    description:
      "Client-side TypeScript port of the two-build game physics engine with Base vs. Tuned replay and Playtest Yourself mode across 8 real held-out items.",
    icon: Gamepad2,
  },
  {
    title: "CPython 3.12 Bytecode Verifier Explorer",
    routeLabel: "/ft-mistral",
    slug: "ft-mistral",
    description:
      "6-model failure-mode breakdown across splits and length buckets, interactive opcode-to-source cross-highlighter, and 30-prompt general-check diff viewer.",
    icon: Binary,
  },
  {
    title: "Opt Ablation, Amdahl & compare.py Builders",
    routeLabel: "/opt-hf · all /opt-*",
    slug: "opt-hf",
    description:
      "Interactive stage waterfalls, per-point memory/phase inspection, run-length Amdahl projections, and live `HALO_*` flag generators across all 7 optimization tracks.",
    icon: Terminal,
  },
] as const;

const inlineCodeStyle =
  "[&_code]:rounded [&_code]:bg-[var(--raised)] [&_code]:px-1.5 [&_code]:py-[1px] [&_code]:font-mono [&_code]:text-[0.84em] [&_code]:text-[var(--code-ink)]";

export function OverviewPage() {
  return (
    <div className="home">
      {/* Editorial Hero */}
      <div className="col">
        <header className="article-head enter" style={{ ["--i" as string]: 1 }}>
          <p className="mb-3 flex items-start gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--muted-text)]">
            <span
              aria-hidden="true"
              className="mt-[5px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--yellow)]"
            />
            <span>
              WHITE CIRCLE HALO COMPETITION · {entryCards.length} VERIFIED SUBMISSIONS · TEAM LEAD{" "}
              {TEAM_LEAD.toUpperCase()}
            </span>
          </p>
          <h1>Halo competition writeups</h1>
          <p className="lede">{overview.standfirst}</p>
        </header>
      </div>

      {/* Flagship KPI Strip & Quick-Jump Interactive Lab Pills */}
      <section
        aria-label="Flagship verified results and interactive labs"
        className="enter mx-auto mt-2 w-[min(100%,62rem)] px-[max(1.5rem,env(safe-area-inset-left,0px))]"
        style={{ ["--i" as string]: 2 }}
      >
        <KpiStrip items={flagshipKpis} />

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-[var(--ink-2)]">
            Interactive labs
          </span>
          {interactiveLabs.map((lab) => {
            const Icon = lab.icon;
            return (
              <Link
                key={lab.slug}
                to="/$slug"
                params={{ slug: lab.slug }}
                className="group inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--slab)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--ink)] no-underline transition-colors hover:border-[var(--edge)] hover:bg-[var(--hover)]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--blue)]" aria-hidden="true" />
                <span>{lab.label}</span>
                <span className="font-mono text-[11px] text-[var(--ink-2)]">{lab.meta}</span>
                <ArrowRight
                  className="h-3 w-3 shrink-0 text-[var(--ink-2)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--ink)]"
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
        className="enter mx-auto mt-12 w-[min(100%,62rem)] px-[max(1.5rem,env(safe-area-inset-left,0px))]"
        style={{ ["--i" as string]: 3 }}
      >
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="workbench-heading" className="mb-0 border-b-0 pb-0">
            Benchmark comparison workbench
          </h2>
          <p className="text-[12.5px] text-[var(--ink-2)]">
            Every figure derived live from verified run records — click{" "}
            <strong className="font-medium text-[var(--ink)]">Quick proof</strong> on any row for
            checks and commands.
          </p>
        </div>
        <BenchmarkWorkbench />
      </section>

      {/* Measurement Contract & Interactive Showcase Built with Lovable */}
      <div className="col mt-14 space-y-12">
        <section
          aria-labelledby="measurement-contract-heading"
          className="prose enter"
          style={{ ["--i" as string]: 4 }}
        >
          <h2 id="measurement-contract-heading">Measurement contract</h2>
          <p className={`text-[14.5px] leading-[1.7] text-[var(--text)] ${inlineCodeStyle}`}>
            {renderInlineCode(
              "Every optimization entry runs our branch and the unchanged Halo base commit side by side in one job via `compare.py run` (one discarded warm-up plus three interleaved repeats per side), scored by geometric mean across all fitted points with every kit check passing (identical batch digests and in-band losses on GPU; bit-identical content hashes on CPU). Every post-training entry reports deterministic program-checked accuracy across three seeds on held-out and fresh splits — graded by CPython 3.12 `compile()` code-object equality or exact two-build simulator replay with BFS ground truth — alongside fixed general-capability retention checks. Zero cherry-picking: every measured point, noise margin, unrun stage, and regression (including our unshipped offline GRPO experiment on `ft-mistral`) is reported directly from archived logs.",
            )}
          </p>
        </section>

        <section
          aria-labelledby="lovable-showcase-heading"
          className="enter"
          style={{ ["--i" as string]: 5 }}
        >
          <div className="rounded-[10px] border border-[var(--line)] bg-[var(--slab)] p-4 sm:p-5">
            <div className="flex flex-col gap-3 border-b border-[var(--line)] pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--yellow)_35%,transparent)] bg-[var(--yellow-dim)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--yellow)]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>Built with Lovable · Public, zero sign-in</span>
                </div>
                <h3
                  id="lovable-showcase-heading"
                  className="pt-1 text-[16.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]"
                >
                  Interactive showcase built with Lovable
                </h3>
                <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
                  100% client-side deterministic tooling running directly on verified Halo run
                  artifacts — zero mocked model outputs, zero backend outages.
                </p>
              </div>

              <a
                href={WRITEUPS_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[7px] border border-[var(--edge)] bg-[var(--card)] px-3 py-1.5 font-mono text-[12px] font-medium text-[var(--ink)] no-underline transition-colors hover:bg-[var(--hover)]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-2)]" aria-hidden="true" />
                <span>pavanmanishd/halo-writeups</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-2)]" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {lovableCapabilities.map((cap) => {
                const Icon = cap.icon;
                const cardBody = (
                  <div className="flex h-full flex-col justify-between gap-2 rounded-[8px] border border-[var(--line)] bg-[var(--card)] p-3 transition-colors group-hover:border-[var(--edge)] group-hover:bg-[var(--hover)]/60">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)]">
                          <Icon
                            className="h-3.5 w-3.5 shrink-0 text-[var(--yellow)]"
                            aria-hidden="true"
                          />
                          <span>{cap.title}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[10.5px] text-[var(--ink-2)]">
                          {cap.routeLabel}
                        </span>
                      </div>
                      <p
                        className={`text-[12.5px] leading-[1.5] text-[var(--text)] ${inlineCodeStyle}`}
                      >
                        {renderInlineCode(cap.description)}
                      </p>
                    </div>
                    {cap.slug ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--blue)]">
                        <span>Explore interactive tool</span>
                        <ArrowRight
                          className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-[var(--ink-2)]">
                        Active above on this page
                      </span>
                    )}
                  </div>
                );

                return cap.slug ? (
                  <Link
                    key={cap.title}
                    to="/$slug"
                    params={{ slug: cap.slug }}
                    className="group block no-underline"
                  >
                    {cardBody}
                  </Link>
                ) : (
                  <a key={cap.title} href="#workbench" className="group block no-underline">
                    {cardBody}
                  </a>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
