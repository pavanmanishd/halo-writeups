import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUpRight,
  Binary,
  Cpu,
  ExternalLink,
  Gamepad2,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type * as React from "react";

import { BenchmarkWorkbench } from "@/components/showcase/benchmark-workbench";
import { entryCards, overview } from "@/data/entries";
import { ftMistralWorkedExample } from "@/data/ft-mistral-explorer";
import { TEAM_LEAD, WRITEUPS_REPO_URL } from "@/data/shared";
import { renderInlineCode } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Meter {
  /** Linear fill for the base bar, 0–100. */
  basePct: number;
  /** Linear fill for our bar, 0–100. */
  oursPct: number;
  baseLabel: string;
  oursLabel: string;
}

interface Gauge {
  slug: string;
  tag: string;
  icon: LucideIcon;
  before?: string | undefined;
  value: string;
  label: string;
  detail: string;
  meter: Meter;
  tint: string;
  speedup?: number | undefined;
}

const OPT_TINT = "var(--yellow)";
const FT_TINT = "var(--blue)";

const gauges: Gauge[] = [
  {
    slug: "opt-mistral",
    tag: "Optimization · 16 CPUs",
    icon: Cpu,
    value: "35.43×",
    label: "Mistral Small 4 data processing",
    detail: "1,436.9 → 50,916.5 rows/s · 16 CPUs · original C11",
    meter: {
      basePct: (1436.9 / 50916.5) * 100,
      oursPct: 100,
      baseLabel: "1,436.9 rows/s",
      oursLabel: "50,916.5 rows/s",
    },
    tint: OPT_TINT,
    speedup: 35.43,
  },
  {
    slug: "opt-hf",
    tag: "Optimization · 1× H200",
    icon: Zap,
    value: "3.10×",
    label: "Qwen3-4B offline GRPO",
    detail: "6.96 → 21.6 samples/s · 1× H200 · 16–21 s faster start-up",
    meter: {
      basePct: (6.96 / 21.6) * 100,
      oursPct: 100,
      baseLabel: "6.96 samples/s",
      oursLabel: "21.6 samples/s",
    },
    tint: OPT_TINT,
  },
  {
    slug: "ft-mistral",
    tag: "Post-training",
    icon: Binary,
    before: "9.1%",
    value: "70.7%",
    label: "Python 3.12 bytecode decompile",
    detail: "Ministral-3-8B · 3 seeds · +6.7 pp general check",
    meter: { basePct: 9.1, oursPct: 70.7, baseLabel: "9.1%", oursLabel: "70.7%" },
    tint: FT_TINT,
  },
  {
    slug: "ft-hf",
    tag: "Post-training",
    icon: Gamepad2,
    before: "0.0%",
    value: "77.8%",
    label: "Game patch regression witness",
    detail: "Qwen3-4B · 3 seeds · 0 semantic regressions",
    meter: { basePct: 0, oursPct: 77.8, baseLabel: "0.0%", oursLabel: "77.8%" },
    tint: FT_TINT,
  },
];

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
  "[&_code]:rounded [&_code]:border [&_code]:border-[var(--line)] [&_code]:bg-[var(--raised)] [&_code]:px-1.5 [&_code]:py-[1px] [&_code]:font-mono [&_code]:text-[0.84em] [&_code]:text-[var(--code-ink)]";

/* ------------------------------------------------------------- speed dial --- */

const DIAL_MAX = 50;
const DIAL_TICKS = [1, 2, 3, 5, 10, 20, 30, 50];
const DIAL_LABELS = new Set([1, 2, 5, 10, 20, 50]);

function dialFraction(x: number) {
  return Math.min(1, Math.max(0, Math.log10(Math.max(1, x)) / Math.log10(DIAL_MAX)));
}

/** Rounded so server and client render byte-identical SVG attributes. */
function dialPoint(f: number, r: number): [number, number] {
  const theta = Math.PI * (1 - f);
  const round = (v: number) => Math.round(v * 100) / 100;
  return [round(100 + r * Math.cos(theta)), round(100 - r * Math.sin(theta))];
}

/** Log-scale speedometer from 1× to 50×; the arc ends at the measured row gain. */
function SpeedDial({ value, label }: { value: number; label: string }) {
  const f = dialFraction(value);
  const r = 78;
  const [x0, y0] = dialPoint(0, r);
  const [x1, y1] = dialPoint(f, r);
  const [xe, ye] = dialPoint(1, r);
  const [nx, ny] = dialPoint(f, r - 16);

  return (
    <svg
      viewBox="0 0 200 112"
      role="img"
      aria-label={`${label} on a log scale from 1× to ${DIAL_MAX}×`}
      className="mx-auto block w-full max-w-[19rem]"
    >
      <defs>
        <linearGradient id="dial-amber" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--yellow)" stopOpacity="0.25" />
          <stop offset="1" stopColor="var(--yellow)" />
        </linearGradient>
      </defs>
      <path
        d={`M ${x0} ${y0} A ${r} ${r} 0 0 1 ${xe} ${ye}`}
        fill="none"
        stroke="var(--track-grid)"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d={`M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`}
        fill="none"
        stroke="url(#dial-amber)"
        strokeWidth="9"
        strokeLinecap="round"
        style={{ filter: "drop-shadow(0 0 6px var(--yellow))" }}
      />
      {DIAL_TICKS.map((t) => {
        const tf = dialFraction(t);
        const major = DIAL_LABELS.has(t);
        const [ax, ay] = dialPoint(tf, r - 9);
        const [bx, by] = dialPoint(tf, r - (major ? 16 : 13));
        const [lx, ly] = dialPoint(tf, r - 26);
        return (
          <g key={t}>
            <line
              x1={ax}
              y1={ay}
              x2={bx}
              y2={by}
              stroke={tf <= f ? "var(--yellow)" : "var(--edge)"}
              strokeWidth={major ? 1.4 : 1}
            />
            {major ? (
              <text
                x={lx}
                y={ly + 3}
                textAnchor="middle"
                fontSize="7.5"
                fontFamily="var(--font-mono)"
                fill="var(--ink-2)"
              >
                {t}×
              </text>
            ) : null}
          </g>
        );
      })}
      <line
        x1="100"
        y1="100"
        x2={nx}
        y2={ny}
        stroke="var(--ink)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="100" cy="100" r="4.5" fill="var(--yellow)" />
      <circle cx="100" cy="100" r="1.8" fill="var(--on-ours)" />
    </svg>
  );
}

/* ---------------------------------------------------------- gauge card --- */

function GaugeCard({ gauge, feature }: { gauge: Gauge; feature: boolean }) {
  const Icon = gauge.icon;
  return (
    <Link
      to="/$slug"
      params={{ slug: gauge.slug }}
      className={cn("gauge", feature && "is-feature")}
      style={{ ["--gauge-tint" as string]: gauge.tint }}
    >
      <div className="gauge-top">
        <span className="gauge-tag">
          <Icon aria-hidden="true" />
          <span className="truncate">{gauge.tag}</span>
        </span>
        <span className="gauge-slug">/{gauge.slug}</span>
      </div>

      {feature && gauge.speedup ? (
        <SpeedDial value={gauge.speedup} label={`${gauge.label}: ${gauge.value}`} />
      ) : null}

      <div>
        <div className={cn("gauge-value", feature && "justify-center text-center")}>
          {gauge.before ? <s>{gauge.before}</s> : null}
          <b>{gauge.value}</b>
        </div>
        <div className={cn("mt-2.5", feature && "text-center")}>
          <div className="gauge-label">{gauge.label}</div>
          <div className="gauge-detail">{gauge.detail}</div>
        </div>
      </div>

      <div className="meter" aria-hidden="true">
        <div className="meter-row">
          <span>Base</span>
          <span className="meter-track">
            <span
              className="meter-fill"
              style={{
                width: `${gauge.meter.basePct}%`,
                minWidth: gauge.meter.basePct === 0 ? 0 : undefined,
              }}
            />
          </span>
          <span>{gauge.meter.baseLabel}</span>
        </div>
        <div className="meter-row">
          <span>Ours</span>
          <span className="meter-track">
            <span className="meter-fill is-ours" style={{ width: `${gauge.meter.oursPct}%` }} />
          </span>
          <span>{gauge.meter.oursLabel}</span>
        </div>
      </div>

      <div className="gauge-foot">
        <span>Open the writeup</span>
        <ArrowUpRight aria-hidden="true" />
      </div>
    </Link>
  );
}

/* ------------------------------------------------------- lab thumbnails --- */

const TILE_MAP = ["wwwwwww", "wp..igw", "w.ww..w", "w...i.w", "wwwwwww"];

function TilesThumb() {
  return (
    <div className="thumb-tiles" aria-hidden="true">
      {TILE_MAP.flatMap((row, r) =>
        row.split("").map((k, c) => <i key={`${r}-${c}`} data-k={k === "." ? undefined : k} />),
      )}
    </div>
  );
}

function CodeThumb() {
  const rows = ftMistralWorkedExample.instructions.slice(0, 7);
  return (
    <div className="thumb-code" aria-hidden="true">
      {rows.map((instr) => (
        <span key={instr.index} className={cn(instr.index >= 3 && instr.index <= 4 && "is-hit")}>
          <i>{String(instr.index).padStart(2, "0")}</i>
          <b>{instr.opname}</b>
          {instr.arg}
        </span>
      ))}
    </div>
  );
}

function BarsThumb() {
  const widths = [100, 81, 64, 47, 33];
  return (
    <div className="thumb-bars" aria-hidden="true">
      {widths.map((w, i) => (
        <span
          key={w}
          className={cn(i === 0 ? undefined : i === widths.length - 1 ? "is-amber" : "is-ours")}
          style={{ width: `${w}%` }}
        />
      ))}
    </div>
  );
}

const labs: {
  slug: string;
  kicker: string;
  title: string;
  description: string;
  tint: string;
  thumb: () => React.ReactElement;
}[] = [
  {
    slug: "ft-hf",
    kicker: "Playable",
    title: "Playable game simulator",
    description:
      "Replay Base vs. Tuned answers on two builds of the same level across 8 real held-out items, or find the regression witness yourself with arrow keys.",
    tint: "var(--yellow)",
    thumb: TilesThumb,
  },
  {
    slug: "ft-mistral",
    kicker: "Inspect",
    title: "CPython 3.12 verifier IDE",
    description:
      "Cross-highlight Python source lines to their CPython 3.12 opcodes, toggle the 8 code-object checks, and compare 6 models by failure kind.",
    tint: "var(--blue)",
    thumb: CodeThumb,
  },
  {
    slug: "opt-hf",
    kicker: "Build",
    title: "Systems telemetry & repro builder",
    description:
      "Stage waterfalls, run-length Amdahl projections, and copyable `HALO_*` flag commands for reproducing each measured point.",
    tint: "var(--green)",
    thumb: BarsThumb,
  },
];

/* --------------------------------------------------------------- page --- */

export function OverviewPage() {
  return (
    <div className="home">
      {/* Hero */}
      <section className="hero wide enter" style={{ ["--i" as string]: 0 }}>
        <p className="hero-eyebrow">
          <span className="live-dot is-amber" aria-hidden="true" />
          <span>White Circle Halo</span>
          <span aria-hidden="true">·</span>
          <span>
            <b>{entryCards.length}</b> verified submissions
          </span>
          <span aria-hidden="true">·</span>
          <span>Team lead {TEAM_LEAD}</span>
        </p>
        <h1 className="hero-title">
          Halo competition <em>writeups</em>
        </h1>
        <p className="hero-lede">{overview.standfirst}</p>
        <div className="hero-cta">
          <a href="#workbench" className="btn btn-primary">
            Open the benchmark
            <ArrowDown aria-hidden="true" />
          </a>
          <Link to="/$slug" params={{ slug: "ft-hf" }} className="btn">
            <Gamepad2 aria-hidden="true" className="text-[var(--yellow)]" />
            Play the game simulator
          </Link>
          <span className="hero-hint">
            or press <kbd>⌘</kbd>
            <kbd>K</kbd> to jump
          </span>
        </div>
      </section>

      {/* Telemetry bento */}
      <section
        aria-labelledby="telemetry-heading"
        className="wide enter"
        style={{ ["--i" as string]: 1 }}
      >
        <div className="sec-head">
          <div>
            <span className="eyebrow">
              <span className="idx">01</span> Headline telemetry
            </span>
            <h2 id="telemetry-heading">Four verified results</h2>
          </div>
          <p>
            Paired base-vs.-branch runs and program-checked accuracy. Each gauge opens the full
            writeup with every measured point.
          </p>
        </div>
        <div className="bento">
          {gauges.map((gauge, i) => (
            <GaugeCard key={gauge.slug} gauge={gauge} feature={i === 0} />
          ))}
        </div>
      </section>

      {/* Interactive labs */}
      <section
        aria-labelledby="labs-heading"
        className="wide enter mt-16"
        style={{ ["--i" as string]: 2 }}
      >
        <div className="sec-head">
          <div>
            <span className="eyebrow">
              <span className="idx">02</span> Interactive labs
            </span>
            <h2 id="labs-heading">Instruments you can drive</h2>
          </div>
          <p>Everything runs client-side on archived run artifacts, with no sign-in.</p>
        </div>
        <div className="labs">
          {labs.map((lab) => {
            const Thumb = lab.thumb;
            return (
              <Link
                key={lab.slug}
                to="/$slug"
                params={{ slug: lab.slug }}
                className="lab"
                style={{ ["--lab-tint" as string]: lab.tint }}
              >
                <div className="lab-thumb">
                  <Thumb />
                </div>
                <div className="lab-body">
                  <div className="lab-kicker">
                    <span>{lab.kicker}</span>
                    <span>/{lab.slug}</span>
                  </div>
                  <div className="lab-title">{lab.title}</div>
                  <p className={cn("lab-desc", inlineCodeStyle)}>
                    {renderInlineCode(lab.description)}
                  </p>
                  <span className="lab-go">
                    Launch
                    <ArrowUpRight aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Interactive 9-Track Benchmark Comparison Workbench */}
      <section
        id="workbench"
        aria-labelledby="workbench-heading"
        className="wide enter mt-16 scroll-mt-20"
        style={{ ["--i" as string]: 3 }}
      >
        <div className="sec-head">
          <div>
            <span className="eyebrow">
              <span className="idx">03</span> All nine tracks
            </span>
            <h2 id="workbench-heading">Benchmark comparison workbench</h2>
          </div>
          <p>
            Every figure derived live from verified run records. Click{" "}
            <strong className="font-medium text-[var(--ink)]">Quick proof</strong> on any row for
            checks and commands.
          </p>
        </div>
        <BenchmarkWorkbench />
      </section>

      {/* Measurement contract & interactive showcase built with Lovable */}
      <div className="wide mt-16 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section
          aria-labelledby="measurement-contract-heading"
          className="prose panel enter p-5 sm:p-6"
          style={{ ["--i" as string]: 4 }}
        >
          <span className="eyebrow">
            <span className="idx">04</span> Method
          </span>
          <h2
            id="measurement-contract-heading"
            className="mt-2 font-display text-[1.375rem] font-semibold tracking-[-0.03em] text-[var(--ink)]"
          >
            Measurement contract
          </h2>
          <p className={`mt-3 text-[14px] leading-[1.7] text-[var(--text)] ${inlineCodeStyle}`}>
            {renderInlineCode(
              "Every optimization entry runs our branch and the unchanged Halo base commit side by side in one job via `compare.py run` (one discarded warm-up plus three interleaved repeats per side), scored by geometric mean across all fitted points with every kit check passing (identical batch digests and in-band losses on GPU; bit-identical content hashes on CPU). Every post-training entry reports deterministic program-checked accuracy across three seeds on held-out and fresh splits — graded by CPython 3.12 `compile()` code-object equality or exact two-build simulator replay with BFS ground truth — alongside fixed general-capability retention checks. Zero cherry-picking: every measured point, noise margin, unrun stage, and regression (including our unshipped offline GRPO experiment on `ft-mistral`) is reported directly from archived logs.",
            )}
          </p>
        </section>

        <section
          aria-labelledby="lovable-showcase-heading"
          className="panel enter p-5 sm:p-6"
          style={{ ["--i" as string]: 5 }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--yellow)_35%,transparent)] bg-[var(--yellow-dim)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--yellow)]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Built with Lovable · Public, zero sign-in</span>
              </div>
              <h2
                id="lovable-showcase-heading"
                className="font-display text-[1.375rem] font-semibold tracking-[-0.03em] text-[var(--ink)]"
              >
                Interactive showcase built with Lovable
              </h2>
              <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
                100% client-side deterministic tooling running directly on verified Halo run
                artifacts — zero mocked model outputs, zero backend outages.
              </p>
            </div>

            <a
              href={WRITEUPS_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn h-8 shrink-0 self-start px-3 font-mono text-[12px]"
            >
              <ExternalLink className="text-[var(--ink-2)]" aria-hidden="true" />
              <span>pavanmanishd/halo-writeups</span>
            </a>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {lovableCapabilities.map((cap) => {
              const Icon = cap.icon;
              const cardBody = (
                <div className="flex h-full flex-col gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--slab)] p-3 transition-colors group-hover:border-[color-mix(in_srgb,var(--yellow)_40%,var(--line))] group-hover:bg-[var(--hover)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)]">
                      <Icon
                        className="h-3.5 w-3.5 shrink-0 text-[var(--yellow)]"
                        aria-hidden="true"
                      />
                      <span>{cap.title}</span>
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] text-[var(--ink-2)]">
                    {cap.routeLabel}
                  </span>
                  <p
                    className={`text-[12.5px] leading-[1.5] text-[var(--text)] ${inlineCodeStyle}`}
                  >
                    {renderInlineCode(cap.description)}
                  </p>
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
        </section>
      </div>
    </div>
  );
}
