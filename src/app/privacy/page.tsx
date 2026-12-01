import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LegalLayout from "@/components/legal/LegalLayout";
import { buildPageMetadata } from "@/lib/seo/seo";
import { getPublicLegalContent } from "@/lib/cms/legalContent";
import { DEFAULT_PRIVACY_CONTENT } from "@/lib/cms/legalDefaults";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getPublicLegalContent("privacy");
  return buildPageMetadata(content.seo, {
    title: DEFAULT_PRIVACY_CONTENT.seo.metaTitle || "Privacy Policy | Pixelogik Media & Advertising",
    description: DEFAULT_PRIVACY_CONTENT.seo.metaDescription || "",
    path: "/privacy",
  });
}

export default async function PrivacyPage() {
  const content = await getPublicLegalContent("privacy");
  if (content.is_active === false) notFound();

  return (
    <LegalLayout
      titlePrefix={content.hero.titlePrefix}
      title={content.hero.title}
      subtitle={content.hero.subtitle}
      updated={content.updated}
      path="/privacy"
      breadcrumbName="Privacy Policy"
      tocLabel="Privacy policy sections"
      sections={content.sections.map((s, i) => ({ ...s, title: `${i + 1}. ${s.title}` }))}
    />
  );
}
