import { getServiceDetailContent } from "./actions";
import ServiceDetailRichEditor from "./ServiceDetailRichEditor";
import { getDefaultServiceDetailContent } from "@/data/service-page-defaults";
import { getShowcaseContent } from "@/app/admin/portfolio/actions";
import { DEFAULT_SHOWCASE_ITEMS } from "@/data/portfolio-defaults";

export const dynamic = "force-dynamic";

interface Props {
  params: {
    slug: string;
  };
}

export default async function ServiceDetailAdminPage({ params }: Props) {
  const slug = params.slug;
  const [contentRes, showcaseRes] = await Promise.all([
    getServiceDetailContent(slug),
    getShowcaseContent(),
  ]);

  let content = contentRes;
  if (!content) {
    content = getDefaultServiceDetailContent(slug);
  }

  const portfolioItems =
    showcaseRes?.items && showcaseRes.items.length > 0
      ? showcaseRes.items
      : DEFAULT_SHOWCASE_ITEMS;

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <ServiceDetailRichEditor
        initialContent={content}
        slug={slug}
        portfolioItems={portfolioItems}
      />
    </div>
  );
}
