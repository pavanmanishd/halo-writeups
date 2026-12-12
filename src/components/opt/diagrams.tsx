import * as React from "react";

import type { DiagramKind } from "@/data/types";

const FG = "var(--ink)";
const MUTED = "var(--ink-2)";
const BORDER = "var(--edge)";
const CARD = "var(--card)";
const SLAB = "var(--slab)";
const PRIMARY = "var(--chart-1)";
const PRIMARY_SOFT = "var(--yellow-dim)";
const PRIMARY_FG = "var(--on-ours)";

interface DiagramInteraction {
  activeBadge: number | null;
  onHoverBadge: (badge: number | null) => void;
  onSelectBadge: (badge: number) => void;
}

function scrollToChange(n: number) {
  if (typeof document === "undefined") return;
  const byId = document.getElementById(`change-${n}`);
  if (byId) {
    byId.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const sections = document.querySelectorAll<HTMLElement>(".article section[aria-label]");
  const target = sections[n - 1];
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function Box({
  x,
  y,
  w,
  h = 46,
  title,
  sub,
  changed = false,
  badges = [],
  interaction,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  title: string;
  sub?: string;
  changed?: boolean;
  badges?: number[];
  interaction?: DiagramInteraction | undefined;
}) {
  const primaryBadge = badges[badges.length - 1] ?? null;
  const active = interaction?.activeBadge ?? null;
  const isHighlighted = active !== null && badges.includes(active);
  const isDimmed = active !== null && !isHighlighted;
  const interactive = primaryBadge !== null && Boolean(interaction);

  return (
    <g
      style={{
        cursor: interactive ? "pointer" : "default",
        opacity: isDimmed ? 0.45 : 1,
        transition: "opacity 0.16s ease",
      }}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `${title}, change ${badges.join(", ")}` : undefined}
      onMouseEnter={interactive ? () => interaction?.onHoverBadge(primaryBadge) : undefined}
      onMouseLeave={interactive ? () => interaction?.onHoverBadge(null) : undefined}
      onClick={interactive ? () => interaction?.onSelectBadge(primaryBadge) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                interaction?.onSelectBadge(primaryBadge);
              }
            }
          : undefined
      }
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        fill={changed ? PRIMARY_SOFT : CARD}
        stroke={isHighlighted || changed ? PRIMARY : BORDER}
        strokeWidth={isHighlighted ? 2.25 : changed ? 1.5 : 1}
      />
      <text x={x + 10} y={y + (sub ? 19 : h / 2 + 4)} fontSize={12} fontWeight={600} fill={FG}>
        {title}
      </text>
      {sub ? (
        <text x={x + 10} y={y + 35} fontSize={10.5} fill={MUTED}>
          {sub}
        </text>
      ) : null}
      {badges.map((n, i) => (
        <Badge key={n} x={x + w - 12 - i * 22} y={y} n={n} interaction={interaction} />
      ))}
    </g>
  );
}

function Badge({
  x,
  y,
  n,
  interaction,
}: {
  x: number;
  y: number;
  n: number;
  interaction?: DiagramInteraction | undefined;
}) {
  const isHighlighted = interaction?.activeBadge === n;
  return (
    <g
      style={{ cursor: interaction ? "pointer" : "default" }}
      onMouseEnter={(e) => {
        if (!interaction) return;
        e.stopPropagation();
        interaction.onHoverBadge(n);
      }}
      onMouseLeave={(e) => {
        if (!interaction) return;
        e.stopPropagation();
        interaction.onHoverBadge(null);
      }}
      onClick={(e) => {
        if (!interaction) return;
        e.stopPropagation();
        interaction.onSelectBadge(n);
      }}
    >
      <circle
        cx={x}
        cy={y}
        r={isHighlighted ? 10.5 : 9}
        fill={PRIMARY}
        stroke={SLAB}
        strokeWidth={2}
      />
      <text x={x} y={y + 3.5} fontSize={10} fontWeight={700} textAnchor="middle" fill={PRIMARY_FG}>
        {n}
      </text>
    </g>
  );
}

function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={MUTED}
      strokeWidth={1.25}
      markerEnd="url(#arrow)"
    />
  );
}

function Label({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: string;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={11.5}
      fontWeight={600}
      letterSpacing="0"
      fill={MUTED}
      textAnchor={anchor}
    >
      {children}
    </text>
  );
}

function Defs() {
  return (
    <defs>
      <marker
        id="arrow"
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="7"
        markerHeight="7"
        orient="auto-start-reverse"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" fill={MUTED} />
      </marker>
    </defs>
  );
}

function Plus({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={10} fill={CARD} stroke={MUTED} />
      <text x={x} y={y + 4} fontSize={13} textAnchor="middle" fill={MUTED}>
        +
      </text>
    </g>
  );
}

function GlimmerLayer({ interaction }: { interaction: DiagramInteraction }) {
  const stack = Array.from({ length: 52 }, (_, i) => i);
  const kept = 9;
  return (
    <svg viewBox="0 0 820 470" className="h-auto w-full" role="img" aria-labelledby="glimmer-title">
      <title id="glimmer-title">
        Where the six switches act in one Muse Glimmer decoder layer, in the layer stack and in the
        head.
      </title>
      <Defs />
      <Label x={14} y={18}>
        Attention block, one of 52 layers
      </Label>
      <Box
        x={14}
        y={34}
        w={132}
        title="RMSNorm"
        sub="1 + w held in bf16"
        changed
        badges={[5]}
        interaction={interaction}
      />
      <Arrow x1={146} y1={57} x2={166} y2={57} />
      <Box
        x={168}
        y={34}
        w={176}
        title="q, k, v projections"
        sub="frozen base in e4m3"
        changed
        badges={[1]}
        interaction={interaction}
      />
      <Box
        x={168}
        y={90}
        w={176}
        title="LoRA A for q, k and v"
        sub="one GEMM, in-place adds"
        changed
        badges={[3]}
        interaction={interaction}
      />
      <line x1={256} y1={80} x2={256} y2={90} stroke={MUTED} strokeDasharray="2 2" />
      <Arrow x1={344} y1={57} x2={364} y2={57} />
      <Box
        x={366}
        y={34}
        w={130}
        title="Attention"
        sub="FlashAttention 3"
        interaction={interaction}
      />
      <Arrow x1={496} y1={57} x2={516} y2={57} />
      <Box
        x={518}
        y={34}
        w={132}
        title="o projection"
        sub="e4m3 base + LoRA"
        changed
        badges={[1]}
        interaction={interaction}
      />
      <Arrow x1={650} y1={57} x2={664} y2={57} />
      <Plus x={676} y={57} />

      <Label x={14} y={170}>
        MLP block
      </Label>
      <Box
        x={14}
        y={186}
        w={132}
        title="RMSNorm"
        sub="1 + w held in bf16"
        changed
        badges={[5]}
        interaction={interaction}
      />
      <Arrow x1={146} y1={209} x2={166} y2={209} />
      <Box
        x={168}
        y={186}
        w={176}
        title="gate and up"
        sub="frozen base in e4m3"
        changed
        badges={[1]}
        interaction={interaction}
      />
      <Box
        x={168}
        y={242}
        w={176}
        title="LoRA A for gate and up"
        sub="one GEMM, in-place adds"
        changed
        badges={[3]}
        interaction={interaction}
      />
      <line x1={256} y1={232} x2={256} y2={242} stroke={MUTED} strokeDasharray="2 2" />
      <Arrow x1={344} y1={209} x2={364} y2={209} />
      <Box
        x={366}
        y={186}
        w={130}
        title="SiLU(gate) × up"
        sub="unchanged"
        interaction={interaction}
      />
      <Arrow x1={496} y1={209} x2={516} y2={209} />
      <Box
        x={518}
        y={186}
        w={132}
        title="down"
        sub="e4m3 base + LoRA"
        changed
        badges={[1]}
        interaction={interaction}
      />
      <Arrow x1={650} y1={209} x2={664} y2={209} />
      <Plus x={676} y={209} />

      <Label x={14} y={322}>
        Head, after layer 52
      </Label>
      <Box
        x={14}
        y={338}
        w={132}
        title="Final RMSNorm"
        sub="1 + w held in bf16"
        changed
        badges={[5]}
        interaction={interaction}
      />
      <Arrow x1={146} y1={361} x2={166} y2={361} />
      <Box
        x={168}
        y={338}
        w={176}
        title="Rows with a label"
        sub="labels of -100 dropped first"
        changed
        badges={[2]}
        interaction={interaction}
      />
      <Arrow x1={344} y1={361} x2={364} y2={361} />
      <Box
        x={366}
        y={338}
        w={284}
        title="Fused linear cross-entropy, in chunks"
        sub="softcap inside; the 202k-wide logits never exist"
        changed
        badges={[2]}
        interaction={interaction}
      />

      <Label x={14} y={428}>
        Start-up
      </Label>
      <Box
        x={92}
        y={410}
        w={250}
        h={34}
        title="Imports only on the path that runs"
        changed
        badges={[6]}
        interaction={interaction}
      />
      <Arrow x1={342} y1={427} x2={364} y2={427} />
      <Box
        x={366}
        y={410}
        w={284}
        h={34}
        title="Weights streamed on pinned threads"
        changed
        badges={[6]}
        interaction={interaction}
      />

      <Label x={730} y={18} anchor="middle">
        Layer stack
      </Label>
      <g
        style={{
          cursor: "pointer",
          opacity: interaction.activeBadge !== null && interaction.activeBadge !== 4 ? 0.45 : 1,
          transition: "opacity 0.16s ease",
        }}
        onMouseEnter={() => interaction.onHoverBadge(4)}
        onMouseLeave={() => interaction.onHoverBadge(null)}
        onClick={() => interaction.onSelectBadge(4)}
      >
        {stack.map((i) => {
          const isKept = i < kept;
          return (
            <rect
              key={i}
              x={700}
              y={30 + i * 6}
              width={60}
              height={4.5}
              rx={1}
              fill={isKept ? PRIMARY : BORDER}
            />
          );
        })}
        <Badge x={770} y={30} n={4} interaction={interaction} />
        <text x={700} y={30 + 52 * 6 + 14} fontSize={10.5} fill={FG} fontWeight={600}>
          top 9 kept at 4k × 5
        </text>
        <text x={700} y={30 + 52 * 6 + 28} fontSize={10.5} fill={MUTED}>
          43 recomputed
        </text>
        <text x={700} y={30 + 52 * 6 + 42} fontSize={10.5} fill={MUTED}>
          in the backward
        </text>
      </g>
    </svg>
  );
}

function GrpoStep({ interaction }: { interaction: DiagramInteraction }) {
  return (
    <svg viewBox="0 0 848 420" className="h-auto w-full" role="img" aria-labelledby="grpo-title">
      <title id="grpo-title">
        The offline GRPO step and start-up on the base and on this branch, with the changes
        numbered.
      </title>
      <Defs />
      <Label x={14} y={18}>
        Base
      </Label>
      <Label x={434} y={18}>
        This branch
      </Label>
      <line x1={420} y1={10} x2={420} y2={410} stroke={BORDER} />

      <Label x={14} y={46}>
        Batch 1: one row per step
      </Label>
      <Box x={14} y={56} w={94} title="Forward" sub="eager kernels" interaction={interaction} />
      <Arrow x1={108} y1={79} x2={120} y2={79} />
      <Box
        x={122}
        y={56}
        w={140}
        title="Backward"
        sub="recompute, RNG save"
        interaction={interaction}
      />
      <Arrow x1={262} y1={79} x2={274} y2={79} />
      <Box
        x={276}
        y={56}
        w={130}
        title="Clip, then AdamW"
        sub="separate passes"
        interaction={interaction}
      />

      <Box
        x={434}
        y={56}
        w={118}
        title="Copy the row"
        sub="into static buffers"
        changed
        badges={[2]}
        interaction={interaction}
      />
      <Arrow x1={552} y1={79} x2={564} y2={79} />
      <Box
        x={566}
        y={56}
        w={138}
        title="Replay one graph"
        sub="flash, no recompute"
        changed
        badges={[7, 6, 5, 2]}
        interaction={interaction}
      />
      <Arrow x1={704} y1={79} x2={716} y2={79} />
      <Box
        x={718}
        y={56}
        w={118}
        title="Grouped AdamW"
        sub="clip in its scale"
        changed
        badges={[4, 3]}
        interaction={interaction}
      />
      <text x={434} y={124} fontSize={10.5} fill={MUTED}>
        On the row a step takes 69 ms against 234 ms on the base,
      </text>
      <text x={434} y={139} fontSize={10.5} fill={MUTED}>
        optimizer included, with equal step-1 loss and gradient norm
      </text>

      <Label x={14} y={160}>
        Batch 8: eight rows per micro-batch
      </Label>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <rect
            x={14 + i * 48.5}
            y={172}
            width={42}
            height={46}
            rx={5}
            fill={CARD}
            stroke={BORDER}
          />
          <text
            x={35 + i * 48.5}
            y={192}
            fontSize={10.5}
            fontWeight={600}
            fill={FG}
            textAnchor="middle"
          >
            row {i + 1}
          </text>
          <text x={35 + i * 48.5} y={207} fontSize={9.5} fill={MUTED} textAnchor="middle">
            attn
          </text>
        </g>
      ))}
      <text x={14} y={236} fontSize={10.5} fill={MUTED}>
        one attention call per row, each padded to its own length
      </text>

      <Box
        x={434}
        y={172}
        w={172}
        title="Pack the 8 rows"
        sub="cu_seqlens, no padding"
        changed
        badges={[1]}
        interaction={interaction}
      />
      <Arrow x1={606} y1={195} x2={620} y2={195} />
      <Box
        x={622}
        y={172}
        w={214}
        title="One varlen attention call"
        sub="FlashAttention 3, no recompute"
        changed
        badges={[6, 1]}
        interaction={interaction}
      />

      <Label x={14} y={282}>
        Start-up, inside the launch
      </Label>
      <Box x={14} y={294} w={116} title="Imports" sub="every backend" interaction={interaction} />
      <Arrow x1={130} y1={317} x2={144} y2={317} />
      <Box
        x={146}
        y={294}
        w={130}
        title="Dataset maps"
        sub="fork worker pools"
        interaction={interaction}
      />
      <Arrow x1={276} y1={317} x2={290} y2={317} />
      <Box x={292} y={294} w={114} title="Tokenize" sub="row by row" interaction={interaction} />
      <text x={14} y={364} fontSize={10.5} fill={MUTED}>
        a fork after CUDA init copies the context into every worker:
      </text>
      <text x={14} y={379} fontSize={10.5} fill={MUTED}>
        1 to 4 s per map, whatever its size
      </text>

      <Box
        x={434}
        y={294}
        w={118}
        title="Imports"
        sub="only what runs"
        changed
        badges={[11]}
        interaction={interaction}
      />
      <Arrow x1={552} y1={317} x2={564} y2={317} />
      <Box
        x={566}
        y={294}
        w={138}
        title="Dataset maps"
        sub="train split only"
        changed
        badges={[9, 8]}
        interaction={interaction}
      />
      <Arrow x1={704} y1={317} x2={716} y2={317} />
      <Box
        x={718}
        y={294}
        w={118}
        title="Tokenize"
        sub="one batched call"
        changed
        badges={[10]}
        interaction={interaction}
      />
      <text x={434} y={364} fontSize={10.5} fill={MUTED}>
        start-up 59.1 to 42.8 s at batch 1, 57.9 to 36.4 s at batch 8
      </text>
    </svg>
  );
}

export function Diagram({ kind }: { kind: DiagramKind }) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [canScrollRight, setCanScrollRight] = React.useState(false);
  const [hasScrolled, setHasScrolled] = React.useState(false);
  const [activeBadge, setActiveBadge] = React.useState<number | null>(null);

  React.useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const sync = () => {
      const remaining = el.scrollWidth - el.clientWidth - el.scrollLeft;
      setCanScrollRight(remaining > 8);
      if (el.scrollLeft > 12) setHasScrolled(true);
    };
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", sync);
      ro?.disconnect();
    };
  }, []);

  const interaction: DiagramInteraction = {
    activeBadge,
    onHoverBadge: setActiveBadge,
    onSelectBadge: scrollToChange,
  };

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        className="mechanism-diagram overflow-x-auto overscroll-x-contain pb-1"
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="min-w-[740px]">
          {kind === "glimmer-layer" ? (
            <GlimmerLayer interaction={interaction} />
          ) : (
            <GrpoStep interaction={interaction} />
          )}
        </div>
      </div>

      {canScrollRight ? (
        <div
          aria-hidden="true"
          className="diagram-scroll-hint pointer-events-none absolute inset-y-0 right-0 flex w-14 items-center justify-end pr-1.5"
          style={{
            background: "linear-gradient(to left, var(--slab) 30%, transparent)",
          }}
        >
          {!hasScrolled ? (
            <span className="whitespace-nowrap rounded-full border border-edge bg-card/95 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink shadow-xs">
              Scroll →
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
