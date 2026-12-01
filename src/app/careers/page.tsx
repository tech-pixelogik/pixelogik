import { cache } from "react";
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import { createPublicClient } from "@/lib/supabase/server";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import CareersPageClient from "@/components/careers/CareersPageClient";
import { DEFAULT_CAREERS_CONTENT } from "@/types/careers";
import { getSpecialtyImages } from "@/lib/cms/specialtyImages";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getCareersData = cache(async () => {
  try {
    const supabase = createPublicClient();
    const [careersRes, homeRes, formsRes] = await Promise.all([
      supabase.from("page_content").select("content").eq("id", "careers").single(),
      supabase.from("page_content").select("content").eq("id", "homepage").single(),
      supabase.from("page_content").select("content").eq("id", "custom_forms").single()
    ]);
    return {
      pageContent: careersRes?.data?.content,
      homepageContent: homeRes?.data?.content,
      formsContent: formsRes?.data?.content?.forms || []
    };
  } catch {
    return { pageContent: null, homepageContent: null, formsContent: [] };
  }
});

export async function generateMetadata(): Promise<Metadata> {
  let seo = DEFAULT_CAREERS_CONTENT.seo;
  try {
    const { pageContent } = await getCareersData();
    if (pageContent?.seo) {
      seo = { ...DEFAULT_CAREERS_CONTENT.seo, ...pageContent.seo };
    }
  } catch (err) {
    console.error("Error generating careers metadata:", err);
  }

  return {
    title: seo.metaTitle || "Careers | Pixelogik Media Production UAE",
    description:
      seo.metaDescription ||
      "Join our creative media production crew in Abu Dhabi and Dubai. Explore open roles for Videographers, Photographers, Video Editors, and Creative Producers.",
    keywords: seo.keywords
      ? seo.keywords.split(",").map((k: string) => k.trim())
      : [
          "Pixelogik Careers",
          "Media Production Jobs UAE",
          "Videographer jobs Abu Dhabi",
          "Photographer jobs UAE",
          "Video Editor Jobs Dubai",
        ],
    alternates: {
      canonical: seo.canonicalUrl || "https://pixelogik.ae/careers",
    },
    openGraph: {
      title: seo.metaTitle || "Careers | Pixelogik Media Production UAE",
      description:
        seo.metaDescription ||
        "Join our creative media production crew. Work on high-impact projects across the UAE and beyond.",
      url: seo.canonicalUrl || "https://pixelogik.ae/careers",
      images: seo.ogImage ? [{ url: seo.ogImage }] : [{ url: "/images/careers/hero-crew.jpg" }],
    },
    robots: seo.robots || "index, follow",
  };
}

export default async function CareersPage() {
  const [{ pageContent, homepageContent, formsContent }, specialtyImages] = await Promise.all([
    getCareersData(),
    getSpecialtyImages(),
  ]);

  const content = {
    ...DEFAULT_CAREERS_CONTENT,
    ...(pageContent || {}),
    hero: { ...DEFAULT_CAREERS_CONTENT.hero, ...(pageContent?.hero || {}) },
    rolesSection: { 
      ...DEFAULT_CAREERS_CONTENT.rolesSection, 
      ...(pageContent?.rolesSection || {}),
      roles: pageContent?.rolesSection?.roles || DEFAULT_CAREERS_CONTENT.rolesSection.roles
    },
    freelancerSection: { 
      ...DEFAULT_CAREERS_CONTENT.freelancerSection, 
      ...(pageContent?.freelancerSection || {}),
      formId: pageContent?.specialty?.formId || pageContent?.freelancerSection?.formId || DEFAULT_CAREERS_CONTENT.freelancerSection?.formId || "freelancers-circle"
    },
    storiesSection: { 
      ...DEFAULT_CAREERS_CONTENT.storiesSection, 
      ...(pageContent?.storiesSection || {}),
      stories: pageContent?.storiesSection?.stories || DEFAULT_CAREERS_CONTENT.storiesSection?.stories
    },
    talentPoolSection: { ...DEFAULT_CAREERS_CONTENT.talentPoolSection, ...(pageContent?.talentPoolSection || {}) },
    specialty: {
      ...DEFAULT_CAREERS_CONTENT.specialty,
      ...(pageContent?.specialty || homepageContent?.specialty || {}),
      formId: pageContent?.specialty?.formId || pageContent?.freelancerSection?.formId || DEFAULT_CAREERS_CONTENT.specialty?.formId || "freelancers-circle"
    },
    seo: { ...DEFAULT_CAREERS_CONTENT.seo, ...(pageContent?.seo || {}) }
  };

  // If page is explicitly toggled off in admin, return 404
  if (pageContent && pageContent.is_active === false) {
    notFound();
  }

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Careers", path: "/careers" }])} />
      <CareersPageClient content={content} customForms={formsContent} specialtyImages={specialtyImages} />
    </>
  );
}
