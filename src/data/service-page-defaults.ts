import { DEFAULT_SERVICES, ServiceOfferingItem } from "./services-catalog";
import { SERVICE_DETAILS } from "@/data/service-details";

export type SubOfferingItem = {
  id: string;
  title: string;
  description: string;
  image?: string;
  alt?: string;
  includes: string[];
};

export type FeaturedProjectItem = {
  id: string | number;
  image: string;
  alt: string;
  tag?: string;
  videoUrl?: string;
  client?: string;
  category?: string;
  subcategory?: string;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type ServiceDetailPageContent = {
  /** Editor-only: an unpublished draft is stored for this service */
  hasDraft?: boolean;
  draftSavedAt?: string;
  is_active?: boolean;
  slug: string;
  /** Slug change saved as a draft; applied (URL renamed) when published. */
  pendingSlug?: string;
  catalog?: {
    titlePrimary: string;
    titleSecondary?: string;
    shortTitle?: string;
    tag?: string;
    description: string;
    highlightPhrase?: string;
    tags: string[];
    image: string;
    imageAlt?: string;
    video?: string;
    cta?: string;
    ctaLink?: string;
  };
  hero: {
    title: string;
    videoUrl: string;
    poster?: string;
    posterAlt?: string;
    scrollIndicator: string;
  };
  intro: {
    heading: string;
    projectLinkText: string;
    projectLinkHref: string;
    description?: string;
    paragraph1?: string;
    paragraph2?: string;
    paragraph3?: string;
  };
  whatWeDo: {
    /** Title shown on the left of the section above the cards (e.g. the service name) */
    sectionTitle?: string;
    /** Header shown directly above the cards (e.g. "What We Do") */
    headingTitle: string;
    /** Description shown on the right of the section above the cards */
    headingDescription: string;
    items: SubOfferingItem[];
  };
  featured: {
    headingTitle: string;
    headingDescription: string;
    projects: FeaturedProjectItem[];
    ctaText: string;
    ctaLink: string;
  };
  remaining?: {
    title: string;
    subtitle: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    items: FaqItem[];
  };
  story: {
    title: string;
    subtitle: string;
    btnText: string;
    btnLink: string;
    videoUrl: string;
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
    canonicalUrl: string;
    ogImage: string;
    robots: string;
    ogTitle?: string;
    ogDescription?: string;
    twitterCard?: string;
  };
};

const DEFAULT_VIDEO_PROJECTS: FeaturedProjectItem[] = [];

const DEFAULT_FAQS: FaqItem[] = [
  { id: "faq-1", question: "What is the typical production timeline?", answer: "Turnaround times vary based on scope. Simple shoots can be delivered within 3-5 business days, while larger commercial productions take 2-4 weeks from concept to final delivery." },
  { id: "faq-2", question: "Do you handle filming permits in Abu Dhabi & UAE?", answer: "Yes, our team handles all location permits, media permissions, and regulatory compliance across Abu Dhabi, Dubai, and the wider UAE." },
  { id: "faq-3", question: "Can you provide crew and equipment for multi-day events?", answer: "Yes, we deploy multi-camera crews, aerial drone operators, dedicated sound engineers, and on-site editors for multi-day conferences and exhibitions." },
  { id: "faq-4", question: "What deliverables and video formats do you supply?", answer: "We deliver in 4K UHD, master ProRes files, vertical 9:16 reels for social media, broadcast-ready formats, and compressed web-friendly assets." },
];

export const SERVICE_SLUG_MAP: Record<string, string> = {
  "high-end-productions": "productions",
  "high-end": "productions",
  "events-exhibitions": "event-exhibition",
  "events-and-exhibitions": "event-exhibition",
  "podcast-production": "podcast",
  "content-creation": "social-media",
  "social-media-content-creation": "social-media",
  "ai-visual-production": "ai-visual",
};

// Slugs whose saved content (page_content `service_<slug>` rows, catalog entries) still lives under an older id
export const LEGACY_SERVICE_SLUGS: Record<string, string> = {
  productions: "high-end",
};

export function normalizeServiceSlug(slug: string): string {
  return SERVICE_SLUG_MAP[slug] || slug;
}

export function getDefaultServiceDetailContent(slug: string): ServiceDetailPageContent {
  const canonicalSlug = normalizeServiceSlug(slug);
  const serviceMeta: ServiceOfferingItem | undefined =
    DEFAULT_SERVICES.find(s => s.id === slug || s.id === canonicalSlug || s.ctaLink === `/services/${slug}` || s.ctaLink === `/services/${canonicalSlug}`);
  const detailData = (SERVICE_DETAILS as Record<string, any>)[slug] || (SERVICE_DETAILS as Record<string, any>)[canonicalSlug];

  const titlePrimary = serviceMeta?.titlePrimary || (slug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()));
  const titleSecondary = serviceMeta?.titleSecondary || "in UAE";
  const heroImage = serviceMeta?.image || "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=800&auto=format&fit=crop";

  // Build sub-offerings
  let subOfferings: SubOfferingItem[] = [];
  if (slug === "video-production") {
    subOfferings = [
      { id: "sub-1", title: "Corporate Video Production", description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.", image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=1000&auto=format&fit=crop", includes: ["Concept development", "Pre-production", "Filming & direction", "Corporate films", "Brand & promotional films", "Editing & final delivery"] },
      { id: "sub-2", title: "Event & Conference Video Production", description: "Capture the people, energy and key moments that define your event or exhibition. We provide professional video and photography coverage for conferences, exhibitions, launches, ceremonies, trade shows, corporate events, festivals and live broadcast occasions.", image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=1000&auto=format&fit=crop", includes: ["Multi-camera coverage", "Keynote recording", "Interviews", "Highlight reels", "Social cutdowns", "Same-day delivery"] },
      { id: "sub-3", title: "Interview & Testimonial Video Production", description: "Create authentic human stories through carefully produced interviews and testimonials. From one-to-one conversations to executive profiles and customer stories, we combine thoughtful direction, professional sound and cinematic framing.", image: "https://images.unsplash.com/photo-1601506521937-0121a7fc2a6b?q=80&w=1000&auto=format&fit=crop", includes: ["Executive coaching", "Sound design", "Teleprompter support", "Multi-angle filming", "Color grading", "Captions"] },
      { id: "sub-4", title: "Aerial & Drone Videography", description: "Create inspiring visual content built for today's digital audiences. We produce short-form videos, Reels, branded content, and social assets for Instagram, TikTok, LinkedIn, and other platforms.", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=1000&auto=format&fit=crop", includes: ["FAA/GCAA certified pilots", "4K HDR capture", "Urban flyovers", "FPV cinematography", "Location permits", "Safety clearance"] },
      { id: "sub-5", title: "Timelapse & Hyperlapse Video Production", description: "Capture long-term construction projects, exhibition booth builds, cityscapes, and event setups with high-resolution automated timelapses and moving hyperlapses.", image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1000&auto=format&fit=crop", includes: ["Solar-powered camera rigs", "Long-term monitoring", "Motion control tracking", "Deflickering & grading", "Milestone edits"] },
      { id: "sub-6", title: "Social Media Video Production", description: "Engage mobile-first audiences with punchy vertical reels, short documentaries, TikTok trend integrations, and brand-first storytelling.", image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1000&auto=format&fit=crop", includes: ["9:16 & 1:1 framing", "Dynamic subtitles", "Sound-synced cuts", "Platform optimization", "Batch content shoots"] },
      { id: "sub-7", title: "Documentary & Story-Led Video Production", description: "Long-form visual journalism and cinematic case studies capturing meaningful initiatives, heritage preservation, and transformative government projects.", image: "https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1000&auto=format&fit=crop", includes: ["Research & scripting", "Archival integration", "Original score", "Soundtrack mastering", "Festival mastering"] },
    ];
  } else if (detailData && detailData.offerings) {
    subOfferings = detailData.offerings.map((item: [string, string], idx: number) => ({
      id: `sub-${idx + 1}`,
      title: item[0],
      description: item[1],
      image: heroImage,
      includes: detailData.includes || ["Concept development", "Production", "Final delivery"]
    }));
  } else {
    subOfferings = [
      { id: "sub-1", title: `${titlePrimary} Planning & Strategy`, description: `Full strategic consultation and workflow mapping for ${titlePrimary} across UAE.`, image: heroImage, includes: ["Consultation", "Planning", "Execution"] },
      { id: "sub-2", title: `${titlePrimary} Production Execution`, description: `End-to-end production delivery with professional crews and state-of-the-art equipment.`, image: heroImage, includes: ["Cinematography", "Lighting", "Art direction"] },
      { id: "sub-3", title: `${titlePrimary} Post-Production & Delivery`, description: `Refining assets, editing, color grading, sound design, and master formatting.`, image: heroImage, includes: ["Color grading", "Master formats", "Revisions"] }
    ];
  }

  const introText = detailData?.introduction || serviceMeta?.description || "Pixelogik is a creative media production agency in Abu Dhabi providing photography and video production services for government entities, businesses, brands, and large-scale initiatives.";

  return {
    is_active: true,
    slug,
    catalog: {
      titlePrimary: serviceMeta?.titlePrimary || titlePrimary,
      titleSecondary: serviceMeta?.titleSecondary || titleSecondary,
      shortTitle: serviceMeta?.shortTitle || titlePrimary,
      tag: serviceMeta?.tag || "Visual · Dynamic",
      description: serviceMeta?.description || introText,
      highlightPhrase: serviceMeta?.highlightPhrase || "",
      tags: serviceMeta?.tags || ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "EDITING & FINAL DELIVERY"],
      image: serviceMeta?.image || heroImage,
      video: serviceMeta?.video || "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
      cta: serviceMeta?.cta || `Explore ${titlePrimary}`,
      ctaLink: serviceMeta?.ctaLink || `/services/${slug}`
    },
    hero: {
      title: `${titlePrimary}\n${titleSecondary}`.trim(),
      videoUrl: serviceMeta?.video || "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
      scrollIndicator: "Scroll to Explore"
    },
    intro: {
      heading: `<span>${titlePrimary}</span><br />Built Around Your Audience<br />and Purpose`,
      projectLinkText: "Discuss Your Project",
      projectLinkHref: "/contact",
      description: `<p>${introText}</p><p>Discuss your audience, creative direction, deliverables and schedule with our team to shape a production plan around your brief.</p><p>For businesses, government entities, brands and organisations in Abu Dhabi and across the UAE.</p>`,
      paragraph1: introText,
      paragraph2: "Discuss your audience, creative direction, deliverables and schedule with our team to shape a production plan around your brief.",
      paragraph3: "For businesses, government entities, brands and organisations in Abu Dhabi and across the UAE."
    },
    whatWeDo: {
      sectionTitle: titlePrimary,
      headingTitle: 'What We Do',
      headingDescription: introText,
      items: subOfferings
    },
    featured: {
      headingTitle: `Featured ${titlePrimary}`,
      headingDescription: "Every project has its own story, audience and visual language. Our work is shaped around what each project needs to communicate.",
      projects: DEFAULT_VIDEO_PROJECTS.map(p => ({ ...p, tag: titlePrimary })),
      ctaText: "Discuss Your Project",
      ctaLink: "/contact"
    },
    faq: {
      eyebrow: "FAQ'S",
      title: `Frequently Asked Questions About ${titlePrimary}`,
      items: DEFAULT_FAQS
    },
    story: {
      title: "Have a Story to Tell?\nLet's Work Together",
      subtitle: "Let's connect and discuss how Pixelogik can help elevate your brand's presence across the UAE and the region.",
      btnText: "Contact Us",
      btnLink: "/contact",
      videoUrl: serviceMeta?.video || "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4"
    },
    seo: {
      metaTitle: `${titlePrimary} in UAE | Pixelogik`,
      metaDescription: introText.slice(0, 160),
      keywords: `${slug.replace(/-/g, ", ")}, video production, media services, abu dhabi, uae, pixelogik`,
      canonicalUrl: `https://pixelogik.ae/services/${slug}`,
      ogImage: heroImage,
      robots: "index, follow"
    }
  };
}
