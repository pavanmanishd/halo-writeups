import { createFileRoute } from "@tanstack/react-router";

import { OverviewPage } from "@/components/pages/overview";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Halo writeups" },
      {
        name: "description",
        content:
          "Writeups for our entries in the White Circle Halo competition: seven optimization tracks and two post-training tracks.",
      },
      { property: "og:title", content: "Halo writeups" },
      {
        property: "og:description",
        content:
          "Seven optimization tracks and two post-training tracks from the White Circle Halo competition.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OverviewPage,
});
