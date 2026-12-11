import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { FtEntryPage } from "@/components/pages/ft-entry";
import { OptEntryPage } from "@/components/pages/opt-entry";
import { ftEntries, optEntries } from "@/data/entries";

function findEntry(path: string) {
  const slug = path.replace(/\.html$/, "");
  const opt = optEntries.find((e) => e.slug === slug);
  if (opt) return { kind: "opt" as const, opt };
  const ft = ftEntries.find((e) => e.slug === slug);
  if (ft) return { kind: "ft" as const, ft };
  return null;
}

export const Route = createFileRoute("/$slug")({
  loader: ({ params }) => {
    const found = findEntry(params.slug);
    if (!found) throw notFound();
    const title = found.kind === "opt" ? found.opt.title : found.ft.title;
    return { title };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} · Halo writeups` : "Halo writeups";
    const description = loaderData
      ? `${loaderData.title}: our White Circle Halo entry writeup.`
      : "White Circle Halo entry writeup.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: EntryRoute,
  errorComponent: ({ error }) => (
    <p className="text-sm text-muted-foreground">
      {error instanceof Error ? error.message : "This entry didn't load."}
    </p>
  ),
  notFoundComponent: () => (
    <div className="col article-head">
      <h1>No writeup with that name</h1>
      <p className="lede">
        <Link to="/" className="underline decoration-edge underline-offset-4">
          See all nine writeups
        </Link>
        .
      </p>
    </div>
  ),
});

function EntryRoute() {
  const { slug } = Route.useParams();
  const found = findEntry(slug);
  if (!found) return null;
  return found.kind === "opt" ? (
    <OptEntryPage key={slug} entry={found.opt} />
  ) : (
    <FtEntryPage key={slug} entry={found.ft} />
  );
}
