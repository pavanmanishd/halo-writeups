import * as React from "react";

import type { Command } from "@/data/types";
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
    <button type="button" className="code-copy" onClick={copy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function CodeBlock({
  code,
  label = "shell",
  className,
}: {
  code: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("code-block", className)}>
      <div className="code-bar">
        <span>{label}</span>
        <CopyButton value={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function CommandList({ commands }: { commands: Command[] }) {
  return (
    <>
      {commands.map((command) => (
        <div key={command.label}>
          <h4>{command.label}</h4>
          <CodeBlock code={command.code} />
          {command.note ? (
            <p className="text-[14px] text-muted-foreground">{command.note}</p>
          ) : null}
        </div>
      ))}
    </>
  );
}
