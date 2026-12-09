import * as React from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Command } from "@/data/types";
import { cn } from "@/lib/utils";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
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
    <Button
      variant="ghost"
      size="sm"
      onClick={copy}
      className="text-muted-foreground hover:text-foreground"
      aria-label={copied ? "Copied" : "Copy to clipboard"}
    >
      {copied ? (
        <Check aria-hidden className="h-3.5 w-3.5" />
      ) : (
        <Copy aria-hidden className="h-3.5 w-3.5" />
      )}
      <span>{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

export function CodeBlock({ code, className }: { code: string; className?: string }) {
  return (
    <div
      className={cn("group relative rounded-md border border-border bg-secondary/60", className)}
    >
      <div className="absolute right-2 top-2 opacity-80 transition-opacity group-hover:opacity-100">
        <CopyButton value={code} />
      </div>
      <pre className="overflow-x-auto px-4 pb-4 pt-10 font-mono text-[0.8125rem] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function CommandList({ commands }: { commands: Command[] }) {
  return (
    <div className="space-y-4">
      {commands.map((command) => (
        <div key={command.label} className="space-y-2">
          <p className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
            {command.label}
          </p>
          <CodeBlock code={command.code} />
          {command.note ? <p className="text-xs text-muted-foreground">{command.note}</p> : null}
        </div>
      ))}
    </div>
  );
}
