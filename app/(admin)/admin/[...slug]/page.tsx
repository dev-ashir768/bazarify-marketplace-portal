import { Suspense } from "react";

import { PagePlaceholder } from "@/components/shared/page-placeholder";

type Props = { params: Promise<{ slug: string[] }> };

async function Pending({ params }: Props) {
  const { slug } = await params;
  const title = slug
    .at(-1)!
    .split("-")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(" ");
  return (
    <PagePlaceholder
      title={title}
      description="This section is connected to the menu and your permissions; its screen is being built in the next phase."
    />
  );
}

/** Sections from the backend menu that aren't built yet. Real pages (static routes) take precedence. */
export default function PendingSectionPage({ params }: Props) {
  return (
    <Suspense>
      <Pending params={params} />
    </Suspense>
  );
}
