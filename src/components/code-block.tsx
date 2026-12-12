import * as React from "react";
import { Check, Copy } from "lucide-react";

import type { Command } from "@/data/types";
import { renderInlineCode } from "@/lib/format";
import { cn } from "@/lib/utils";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className="code-copy"
      data-copied={copied ? "true" : undefined}
      onClick={copy}
      aria-label={copied ? "Copied to clipboard" : "Copy code to clipboard"}
    >
      {copied ? (
        <Check className="h-3 w-3" aria-hidden="true" />
      ) : (
        <Copy className="h-3 w-3" aria-hidden="true" />
      )}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

type LangMode = "shell" | "python" | "bytecode" | "plain";

function detectMode(label: string): LangMode {
  const lower = label.toLowerCase();
  if (lower.includes("shell") || lower.includes("bash") || lower === "sh" || lower === "cli") {
    return "shell";
  }
  if (lower.includes("bytecode") || lower.includes("cpython") || lower.includes("dis")) {
    return "bytecode";
  }
  if (lower.includes("python") || lower === "py") {
    return "python";
  }
  return "plain";
}

function highlightShellLine(line: string, lineIndex: number): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith("#")) {
    return (
      <span key={`c-${lineIndex}`} className="tok-comment">
        {line}
      </span>
    );
  }
  const tokenRe =
    /(#.*$|'[^']*'|"[^"]*"|\b[A-Z][A-Z0-9_]{2,}=[^\s\\]+|(?:^|\s)--?[a-zA-Z0-9][a-zA-Z0-9_-]*|\\$)/g;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > last) {
      nodes.push(line.slice(last, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("#") || raw === "\\") {
      nodes.push(
        <span key={`t-${lineIndex}-${k++}`} className="tok-comment">
          {raw}
        </span>,
      );
    } else if (raw.startsWith("'") || raw.startsWith('"')) {
      nodes.push(
        <span key={`t-${lineIndex}-${k++}`} className="tok-str">
          {raw}
        </span>,
      );
    } else if (/^[A-Z][A-Z0-9_]{2,}=/.test(raw)) {
      const eq = raw.indexOf("=");
      nodes.push(
        <React.Fragment key={`t-${lineIndex}-${k++}`}>
          <span className="tok-env">{raw.slice(0, eq + 1)}</span>
          <span>{raw.slice(eq + 1)}</span>
        </React.Fragment>,
      );
    } else {
      const leadingSpace = raw.startsWith(" ") ? " " : "";
      const flag = leadingSpace ? raw.slice(1) : raw;
      if (leadingSpace) nodes.push(leadingSpace);
      nodes.push(
        <span key={`t-${lineIndex}-${k++}`} className="tok-flag">
          {flag}
        </span>,
      );
    }
    last = match.index + raw.length;
  }
  if (last < line.length) nodes.push(line.slice(last));
  return nodes.length ? nodes : line;
}

const PY_KW_RE =
  /(#.*$|'[^']*'|"[^"]*"|\b(?:def|class|for|in|if|elif|else|while|return|continue|break|not|and|or|is|None|True|False|import|from|as|with|try|except|finally|raise|yield|lambda|pass)\b|\b\d+(?:\.\d+)?\b)/g;

function highlightPythonLine(line: string, lineIndex: number): React.ReactNode {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = PY_KW_RE.exec(line)) !== null) {
    if (match.index > last) nodes.push(line.slice(last, match.index));
    const raw = match[0];
    const cls = raw.startsWith("#")
      ? "tok-comment"
      : raw.startsWith("'") || raw.startsWith('"')
        ? "tok-str"
        : /^\d/.test(raw)
          ? "tok-num"
          : "tok-kw";
    nodes.push(
      <span key={`p-${lineIndex}-${k++}`} className={cls}>
        {raw}
      </span>,
    );
    last = match.index + raw.length;
  }
  PY_KW_RE.lastIndex = 0;
  if (last < line.length) nodes.push(line.slice(last));
  return nodes.length ? nodes : line;
}

function highlightBytecodeLine(line: string, lineIndex: number): React.ReactNode {
  const header = line.match(/^(\s*[a-z]+:)(\s*.*)$/);
  if (header?.[1]) {
    return (
      <React.Fragment key={`b-${lineIndex}`}>
        <span className="tok-kw">{header[1]}</span>
        <span>{header[2]}</span>
      </React.Fragment>
    );
  }
  const inst = line.match(/^(\s*\d+\s+)([A-Z][A-Z0-9_]+)(.*)$/);
  if (inst?.[1] && inst[2]) {
    return (
      <React.Fragment key={`b-${lineIndex}`}>
        <span className="tok-idx">{inst[1]}</span>
        <span className="tok-op">{inst[2]}</span>
        <span>{inst[3]}</span>
      </React.Fragment>
    );
  }
  return line;
}

function highlightCode(code: string, mode: LangMode): React.ReactNode {
  if (mode === "plain") return code;
  const lines = code.split("\n");
  return lines.map((line, i) => {
    const rendered =
      mode === "shell"
        ? highlightShellLine(line, i)
        : mode === "python"
          ? highlightPythonLine(line, i)
          : highlightBytecodeLine(line, i);
    return (
      <React.Fragment key={i}>
        {rendered}
        {i < lines.length - 1 ? "\n" : null}
      </React.Fragment>
    );
  });
}

export function CodeBlock({
  code,
  label = "shell",
  wrap = false,
  maxLines,
  className,
}: {
  code: string;
  label?: string | undefined;
  wrap?: boolean | undefined;
  maxLines?: number | undefined;
  className?: string | undefined;
}) {
  const mode = detectMode(label);
  const totalLines = React.useMemo(() => code.split("\n").length, [code]);
  const collapsible = maxLines !== undefined && totalLines > maxLines;
  const [expanded, setExpanded] = React.useState(false);

  const displayCode =
    collapsible && !expanded ? code.split("\n").slice(0, maxLines).join("\n") : code;

  return (
    <div className={cn("code-block", wrap && "is-wrap", className)}>
      <div className="code-bar">
        <span className="code-lang">{label}</span>
        <CopyButton value={code} />
      </div>
      <div className={cn(collapsible && !expanded && "code-expand-wrap")}>
        <pre>
          <code>{highlightCode(displayCode, mode)}</code>
        </pre>
        {collapsible && !expanded ? (
          <div className="code-expand-fade">
            <button type="button" className="code-copy" onClick={() => setExpanded(true)}>
              Expand full listing ({totalLines} lines)
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function CommandList({ commands }: { commands: Command[] }) {
  return (
    <>
      {commands.map((command) => (
        <div key={command.label}>
          <h4>{command.label}</h4>
          <CodeBlock code={command.code} label="shell" />
          {command.note ? (
            <p className="text-[14px] text-muted-foreground">{renderInlineCode(command.note)}</p>
          ) : null}
        </div>
      ))}
    </>
  );
}
