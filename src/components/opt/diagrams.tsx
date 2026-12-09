import type { DiagramKind } from "@/data/types";

const FG = "var(--foreground)";
const MUTED = "var(--muted-foreground)";
const BORDER = "var(--border)";
const CARD = "var(--card)";
const PRIMARY = "var(--primary)";
const PRIMARY_SOFT = "color-mix(in oklab, var(--primary) 10%, transparent)";
const PRIMARY_FG = "var(--primary-foreground)";

function Box({
  x,
  y,
  w,
  h = 46,
  title,
  sub,
  changed = false,
  badges = [],
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  title: string;
  sub?: string;
  changed?: boolean;
  badges?: number[];
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        fill={changed ? PRIMARY_SOFT : CARD}
        stroke={changed ? PRIMARY : BORDER}
        strokeWidth={changed ? 1.5 : 1}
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
        <Badge key={n} x={x + w - 12 - i * 22} y={y} n={n} />
      ))}
    </g>
  );
}

function Badge({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill={PRIMARY} stroke={CARD} strokeWidth={2} />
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
      fontSize={10.5}
      fontWeight={600}
      letterSpacing="0"
      fill={MUTED}
      textAnchor={anchor}
    >
      {children.toUpperCase()}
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

function GlimmerLayer() {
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
      <Box x={14} y={34} w={132} title="RMSNorm" sub="1 + w held in bf16" changed badges={[5]} />
      <Arrow x1={146} y1={57} x2={166} y2={57} />
      <Box
        x={168}
        y={34}
        w={176}
        title="q, k, v projections"
        sub="frozen base in e4m3"
        changed
        badges={[1]}
      />
      <Box
        x={168}
        y={90}
        w={176}
        title="LoRA A for q, k and v"
        sub="one GEMM, in-place adds"
        changed
        badges={[3]}
      />
      <line x1={256} y1={80} x2={256} y2={90} stroke={MUTED} strokeDasharray="2 2" />
      <Arrow x1={344} y1={57} x2={364} y2={57} />
      <Box x={366} y={34} w={130} title="Attention" sub="FlashAttention 3" />
      <Arrow x1={496} y1={57} x2={516} y2={57} />
      <Box
        x={518}
        y={34}
        w={132}
        title="o projection"
        sub="e4m3 base + LoRA"
        changed
        badges={[1]}
      />
      <Arrow x1={650} y1={57} x2={664} y2={57} />
      <Plus x={676} y={57} />

      <Label x={14} y={170}>
        MLP block
      </Label>
      <Box x={14} y={186} w={132} title="RMSNorm" sub="1 + w held in bf16" changed badges={[5]} />
      <Arrow x1={146} y1={209} x2={166} y2={209} />
      <Box
        x={168}
        y={186}
        w={176}
        title="gate and up"
        sub="frozen base in e4m3"
        changed
        badges={[1]}
      />
      <Box
        x={168}
        y={242}
        w={176}
        title="LoRA A for gate and up"
        sub="one GEMM, in-place adds"
        changed
        badges={[3]}
      />
      <line x1={256} y1={232} x2={256} y2={242} stroke={MUTED} strokeDasharray="2 2" />
      <Arrow x1={344} y1={209} x2={364} y2={209} />
      <Box x={366} y={186} w={130} title="SiLU(gate) × up" sub="unchanged" />
      <Arrow x1={496} y1={209} x2={516} y2={209} />
      <Box x={518} y={186} w={132} title="down" sub="e4m3 base + LoRA" changed badges={[1]} />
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
      />

      <Label x={730} y={18} anchor="middle">
        Layer stack
      </Label>
      {stack.map((i) => {
        const fromTop = i;
        const isKept = fromTop < kept;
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
      <Badge x={770} y={30} n={4} />
      <text x={700} y={30 + 52 * 6 + 14} fontSize={10.5} fill={FG} fontWeight={600}>
        top 9 kept at 4k × 5
      </text>
      <text x={700} y={30 + 52 * 6 + 28} fontSize={10.5} fill={MUTED}>
        43 recomputed
      </text>
      <text x={700} y={30 + 52 * 6 + 42} fontSize={10.5} fill={MUTED}>
        in the backward
      </text>
    </svg>
  );
}

function GrpoStep() {
  return (
    <svg viewBox="0 0 820 420" className="h-auto w-full" role="img" aria-labelledby="grpo-title">
      <title id="grpo-title">
        The offline GRPO step and start-up on the base and on this branch, with the changes
        numbered.
      </title>
      <Defs />
      <Label x={14} y={18}>
        Base
      </Label>
      <Label x={424} y={18}>
        This branch
      </Label>
      <line x1={410} y1={10} x2={410} y2={410} stroke={BORDER} />

      <Label x={14} y={46}>
        Batch 1: one row per step
      </Label>
      <Box x={14} y={56} w={110} title="Forward" sub="eager kernels" />
      <Arrow x1={124} y1={79} x2={138} y2={79} />
      <Box x={140} y={56} w={110} title="Backward" sub="recompute, RNG save" />
      <Arrow x1={250} y1={79} x2={264} y2={79} />
      <Box x={266} y={56} w={130} title="Clip, then AdamW" sub="separate passes" />

      <Box
        x={424}
        y={56}
        w={114}
        title="Copy the row"
        sub="into static buffers"
        changed
        badges={[2]}
      />
      <Arrow x1={538} y1={79} x2={550} y2={79} />
      <Box
        x={552}
        y={56}
        w={130}
        title="Replay one graph"
        sub="flash, no recompute"
        changed
        badges={[7, 6, 5, 2]}
      />
      <Arrow x1={682} y1={79} x2={694} y2={79} />
      <Box
        x={696}
        y={56}
        w={116}
        title="Grouped AdamW"
        sub="clip in its scale"
        changed
        badges={[4, 3]}
      />
      <text x={424} y={124} fontSize={10.5} fill={MUTED}>
        On the row a step takes 69 ms against 234 ms on the base,
      </text>
      <text x={424} y={139} fontSize={10.5} fill={MUTED}>
        optimizer included, with equal step-1 loss and gradient norm
      </text>

      <Label x={14} y={160}>
        Batch 8: eight rows per micro-batch
      </Label>
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i}>
          <rect x={14 + i * 47} y={172} width={41} height={46} rx={5} fill={CARD} stroke={BORDER} />
          <text
            x={34.5 + i * 47}
            y={192}
            fontSize={10.5}
            fontWeight={600}
            fill={FG}
            textAnchor="middle"
          >
            row {i + 1}
          </text>
          <text x={34.5 + i * 47} y={207} fontSize={9.5} fill={MUTED} textAnchor="middle">
            attn
          </text>
        </g>
      ))}
      <text x={14} y={236} fontSize={10.5} fill={MUTED}>
        one attention call per row, each padded to its own length
      </text>

      <Box
        x={424}
        y={172}
        w={168}
        title="Pack the 8 rows"
        sub="cu_seqlens, no padding"
        changed
        badges={[1]}
      />
      <Arrow x1={592} y1={195} x2={606} y2={195} />
      <Box
        x={608}
        y={172}
        w={204}
        title="One varlen attention call"
        sub="FlashAttention 3, no recompute"
        changed
        badges={[6, 1]}
      />

      <Label x={14} y={282}>
        Start-up, inside the launch
      </Label>
      <Box x={14} y={294} w={120} title="Imports" sub="every backend" />
      <Arrow x1={134} y1={317} x2={148} y2={317} />
      <Box x={150} y={294} w={120} title="Dataset maps" sub="fork worker pools" />
      <Arrow x1={270} y1={317} x2={284} y2={317} />
      <Box x={286} y={294} w={110} title="Tokenize" sub="row by row" />
      <text x={14} y={364} fontSize={10.5} fill={MUTED}>
        a fork after CUDA init copies the context into every worker:
      </text>
      <text x={14} y={379} fontSize={10.5} fill={MUTED}>
        1 to 4 s per map, whatever its size
      </text>

      <Box x={424} y={294} w={114} title="Imports" sub="only what runs" changed badges={[11]} />
      <Arrow x1={538} y1={317} x2={550} y2={317} />
      <Box
        x={552}
        y={294}
        w={130}
        title="Dataset maps"
        sub="train split only"
        changed
        badges={[9, 8]}
      />
      <Arrow x1={682} y1={317} x2={694} y2={317} />
      <Box x={696} y={294} w={116} title="Tokenize" sub="one batched call" changed badges={[10]} />
      <text x={424} y={364} fontSize={10.5} fill={MUTED}>
        start-up 59.1 to 42.8 s at batch 1, 57.9 to 36.4 s at batch 8
      </text>
    </svg>
  );
}

export function Diagram({ kind }: { kind: DiagramKind }) {
  return (
    <div className="mechanism-diagram overflow-x-auto overscroll-x-contain">
      <div className="min-w-[820px]">
        {kind === "glimmer-layer" ? <GlimmerLayer /> : <GrpoStep />}
      </div>
    </div>
  );
}
