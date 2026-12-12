import * as React from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Cpu, Hash, Home, Search, Sparkles, SunMoon } from "lucide-react";

import { toggleTheme } from "@/components/theme-toggle";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ftCards, optCards } from "@/data/entries";

interface PageSection {
  id: string;
  label: string;
}

function readCurrentSections(): PageSection[] {
  if (typeof document === "undefined") return [];
  const headings = document.querySelectorAll<HTMLElement>(".article h2[id]");
  const out: PageSection[] = [];
  for (const h of headings) {
    const id = h.id;
    if (!id) continue;
    // Strip permalink button text if present
    const clone = h.cloneNode(true) as HTMLElement;
    for (const btn of clone.querySelectorAll(".section-anchor")) btn.remove();
    const label = (clone.textContent ?? "").replace(/\s+/g, " ").trim();
    if (label) out.push({ id, label });
  }
  return out;
}

export function CommandPaletteTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="cmd-trigger"
      onClick={onClick}
      aria-label="Open quick navigation (Command K)"
      title="Jump to writeup or section (⌘K)"
    >
      <Search className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
      <span className="hidden sm:inline">Jump</span>
      <kbd className="hidden sm:inline" aria-hidden="true">
        ⌘K
      </kbd>
    </button>
  );
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [sections, setSections] = React.useState<PageSection[]>([]);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  React.useEffect(() => {
    if (!open) return;
    setSections(readCurrentSections());
  }, [open, pathname]);

  function jumpToSlug(slug: string) {
    onOpenChange(false);
    void navigate({ to: "/$slug", params: { slug } });
  }

  function jumpToHome() {
    onOpenChange(false);
    void navigate({ to: "/" });
  }

  function jumpToSection(id: string) {
    onOpenChange(false);
    window.requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `#${id}`);
      }
    });
  }

  const currentSlug = pathname.replace(/^\//, "").replace(/\.html$/, "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg overflow-hidden border-edge bg-popover p-0 shadow-xl">
        <DialogTitle className="sr-only">Quick navigation</DialogTitle>
        <DialogDescription className="sr-only">
          Jump to any Halo competition writeup or section on the current page.
        </DialogDescription>
        <Command className="bg-popover text-popover-foreground [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]]:px-1.5 [&_[cmdk-input]]:h-11 [&_[cmdk-item]]:px-2.5 [&_[cmdk-item]]:py-2">
          <CommandInput placeholder="Jump to a track, model, or section…" />
          <CommandList className="max-h-[360px]">
            <CommandEmpty>No matching writeup or section.</CommandEmpty>

            {sections.length > 0 ? (
              <>
                <CommandGroup heading="On this page">
                  {sections.map((section) => (
                    <CommandItem
                      key={section.id}
                      value={`section ${section.label} ${section.id}`}
                      onSelect={() => jumpToSection(section.id)}
                      className="cursor-pointer"
                    >
                      <Hash className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      <span className="truncate">{section.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
                <CommandSeparator />
              </>
            ) : null}

            <CommandGroup heading={`Optimization (${optCards.length})`}>
              {optCards.map((card) => (
                <CommandItem
                  key={card.slug}
                  value={`${card.name} ${card.what} ${card.slug} ${card.row ?? ""} optimization`}
                  onSelect={() => jumpToSlug(card.slug)}
                  className="cursor-pointer justify-between"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Cpu
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-foreground">
                        {card.name}
                        {currentSlug === card.slug ? (
                          <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                            current
                          </span>
                        ) : null}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {card.what}
                      </span>
                    </span>
                  </span>
                  <span className="num ml-3 shrink-0 font-mono text-xs font-semibold text-yellow">
                    {card.headline}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading={`Post-training (${ftCards.length})`}>
              {ftCards.map((card) => (
                <CommandItem
                  key={card.slug}
                  value={`${card.name} ${card.what} ${card.slug} post-training lora`}
                  onSelect={() => jumpToSlug(card.slug)}
                  className="cursor-pointer justify-between"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Sparkles
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-foreground">
                        {card.name}
                        {currentSlug === card.slug ? (
                          <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                            current
                          </span>
                        ) : null}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {card.what}
                      </span>
                    </span>
                  </span>
                  <span className="num ml-3 shrink-0 font-mono text-xs font-semibold text-yellow">
                    {card.headline}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Navigation">
              <CommandItem
                value="all writeups home overview index"
                onSelect={jumpToHome}
                className="cursor-pointer"
              >
                <Home className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>All 9 writeups</span>
              </CommandItem>
              <CommandItem
                value="switch theme light dark mode appearance"
                onSelect={() => {
                  onOpenChange(false);
                  toggleTheme();
                }}
                className="cursor-pointer"
              >
                <SunMoon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>Toggle light / dark theme</span>
              </CommandItem>
            </CommandGroup>
          </CommandList>
          <div className="flex items-center justify-between border-t border-border bg-surface px-3 py-2 font-mono text-[11px] text-muted-foreground">
            <span>↑↓ navigate · ↵ open</span>
            <span>esc close</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
