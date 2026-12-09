<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Halo writeups

- Entry numbers live only in `src/data/` (one typed file per entry, registry in `entries.ts`); components derive everything. Why: one source of truth for charts, tables and gains.
- Entry pages are one dynamic route `src/routes/$slug.tsx` that looks the slug up in the registry. Why: adding an entry needs no new route file.
- Old hash links (`/#/<slug>`) are rewritten to `/<slug>` by the inline script in `__root.tsx`. Why: keep previously shared links working.
- Recharts stays on v2. Why: the template's `ui/chart.tsx` and the existing tooltip formatters are typed for v2.
- Optimization report presentation is scoped to report classes; mobile contents reuse the desktop section list and only mechanism diagrams scroll horizontally. Why: preserve entry content and chart calculations while allowing narrow-screen reading.
