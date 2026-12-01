import type { Metadata } from "next";
import ServicePage, { generateMetadata as generateSlugMetadata } from "../[slug]/page";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return generateSlugMetadata({ params: { slug: "video-production" } });
}

export default async function VideoProductionPage() {
  return <ServicePage params={{ slug: "video-production" }} />;
}
