import React from "react";
import ProjectDetailRichEditor from "./ProjectDetailRichEditor";
import { getProjectDetailContent, getAdminClients } from "./actions";
import { getProjectOptions } from "../actions";
import { getDefaultProjectDetailContent } from "@/data/project-detail-defaults";
import { getShowcaseContent } from "@/app/admin/portfolio/actions";
import { DEFAULT_SHOWCASE_ITEMS } from "@/data/portfolio-defaults";

export const metadata = {
  title: "Edit Project | Pixelogik Admin",
};

export const dynamic = "force-dynamic";

export default async function ProjectDetailAdminPage({
  params,
}: {
  params: { slug: string };
}) {
  const rawSlug = params?.slug ? decodeURIComponent(params.slug) : "";
  const slug = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || rawSlug;

  const [contentRes, showcaseRes, savedOptions, adminClients] = await Promise.all([
    getProjectDetailContent(slug, true).catch(() => null),
    getShowcaseContent().catch(() => null),
    getProjectOptions().catch(() => null),
    getAdminClients().catch(() => []),
  ]);

  const portfolioItems =
    showcaseRes?.items && showcaseRes.items.length > 0
      ? showcaseRes.items
      : DEFAULT_SHOWCASE_ITEMS;

  const content = contentRes || getDefaultProjectDetailContent(slug);

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <ProjectDetailRichEditor
        initialContent={content}
        portfolioItems={portfolioItems}
        savedCategoryOptions={savedOptions?.categories}
        savedServiceOptions={savedOptions?.services}
        availableClients={adminClients || []}
      />
    </div>
  );
}
