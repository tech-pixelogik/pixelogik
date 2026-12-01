import { cache } from 'react';
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import { createPublicClient } from "@/lib/supabase/server";
import { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/seo';
import { notFound } from 'next/navigation';
import BlogClient from "@/components/projects/BlogClient";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getProjectsData = cache(async () => {
  const supabase = createPublicClient();
  let { data } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'projects')
    .single();

  if (!data?.content) {
    const fallbackStories = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'stories')
      .single();
    data = fallbackStories.data;
  }

  if (!data?.content) {
    const fallbackBlog = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'blog')
      .single();
    data = fallbackBlog.data;
  }

  return data;
});

export async function generateMetadata(): Promise<Metadata> {
  const data = await getProjectsData();
  const seo = data?.content?.seo || {};

  return buildPageMetadata(seo, {
    title: "Projects | Pixelogik",
    description: "Explore projects, case studies, and creative media productions by Pixelogik.",
    path: "/projects",
  });
}

import { getGlobalCallToAction } from "@/lib/cms/callToAction";

export default async function ProjectsPage() {
  const [data, globalCta] = await Promise.all([
    getProjectsData(),
    getGlobalCallToAction()
  ]);

  const content = data?.content || {};

  // If page is toggled off in admin, return 404
  if (content.is_active === false) {
    notFound();
  }

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Projects", path: "/projects" }])} />
      <BlogClient content={{ ...content, inquiry: globalCta }} />
    </>
  );
}
