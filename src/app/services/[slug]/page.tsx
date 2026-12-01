import { formatRichText, decodeHtmlEntities } from "@/lib/text/richText";
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd, serviceJsonLd } from "@/lib/seo/structuredData";
import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/server";
import { getDefaultServiceDetailContent, LEGACY_SERVICE_SLUGS, normalizeServiceSlug, ServiceDetailPageContent } from "@/data/service-page-defaults";
import ServiceCardTransitions from "@/components/services/ServiceCardTransitions";
import ServiceCardDescription from "@/components/services/ServiceCardDescription";
import ServicePixelDivider from "@/components/services/ServicePixelDivider";
import ServicesFAQ from "@/components/services/ServicesFAQ";
import StorySection from "@/components/shared/StorySection";
import ServiceFeaturedShowcase from "@/components/services/ServiceFeaturedShowcase";
import RemainingServices from "@/components/services/RemainingServices";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import ScrollRevealText from "@/components/shared/ScrollRevealText";
import Button from "@/components/ui/Button";
import styles from "@/components/services/video-production.module.css";
import cards from "@/components/services/ServiceCards.module.css";
import { getGlobalCallToAction } from "@/lib/cms/callToAction";
import { resolveVideoSource } from "@/lib/media/video";
import { DEFAULT_SERVICES, ServiceOfferingItem } from "@/data/services-catalog";

type Props = { params: { slug: string } };

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

// No slugs prebuilt at deploy; each one is rendered on first visit, then cached
export async function generateStaticParams() {
  return [];
}

const getServiceData = cache(async (slug: string): Promise<ServiceDetailPageContent> => {
  const canonicalSlug = normalizeServiceSlug(slug);
  try {
    const supabase = createPublicClient();
    let { data } = await supabase
      .from("page_content")
      .select("content")
      .eq("id", `service_${slug}`)
      .single();

    if (!data?.content && canonicalSlug !== slug) {
      const fallbackRes = await supabase
        .from("page_content")
        .select("content")
        .eq("id", `service_${canonicalSlug}`)
        .single();
      data = fallbackRes.data;
    }

    const legacySlug = LEGACY_SERVICE_SLUGS[canonicalSlug];
    if (!data?.content && legacySlug) {
      const legacyRes = await supabase
        .from("page_content")
        .select("content")
        .eq("id", `service_${legacySlug}`)
        .single();
      data = legacyRes.data;
    }

    if (data?.content) {
      return {
        ...getDefaultServiceDetailContent(slug),
        ...data.content,
        slug,
      };
    }
  } catch (e) {
    console.error(`Error fetching service content for ${slug}:`, e);
  }

  return getDefaultServiceDetailContent(slug);
});

const getServicesList = cache(async (): Promise<ServiceOfferingItem[]> => {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("page_content")
      .select("items:content->services->items")
      .eq("id", "services")
      .single();

    if (error || !data) {
      return DEFAULT_SERVICES;
    }

    const items = (data as any).items;
    if (items && Array.isArray(items) && items.length > 0) {
      return items.map((item: any) => ({
        id: item.id || "",
        titlePrimary: item.titlePrimary || "Untitled Service",
        titleSecondary: item.titleSecondary || "",
        shortTitle: item.shortTitle || item.titlePrimary || "",
        tag: item.tag || "",
        tags: Array.isArray(item.tags) ? item.tags : [],
        image: item.image || "",
        video: item.video || "",
        cta: item.cta || "",
        ctaLink: item.ctaLink || `/services/${item.id}`,
        description: item.description || "",
        highlightPhrase: item.highlightPhrase || "",
      }));
    }
    return DEFAULT_SERVICES;
  } catch (e) {
    console.error("Error fetching services offerings list:", e);
    return DEFAULT_SERVICES;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const content = await getServiceData(params.slug);
  const seo = content.seo || {};

  return {
    title: seo.metaTitle || `${content.hero?.title?.replace(/\n/g, " ") || params.slug} | Pixelogik`,
    description: seo.metaDescription || content.intro?.paragraph1 || "Media Production Services in UAE",
    keywords: seo.keywords ? seo.keywords.split(",").map((k) => k.trim()) : undefined,
    alternates: {
      canonical: seo.canonicalUrl || `https://pixelogik.ae/services/${params.slug}`,
    },
    openGraph: {
      title: seo.ogTitle || seo.metaTitle || `${content.hero?.title?.replace(/\n/g, " ") || params.slug} | Pixelogik`,
      description: seo.ogDescription || seo.metaDescription || content.intro?.paragraph1 || "Media Production Services in UAE",
      url: seo.canonicalUrl || `https://pixelogik.ae/services/${params.slug}`,
      images: seo.ogImage ? [{ url: seo.ogImage }] : undefined,
    },
    twitter: {
      card: seo.twitterCard === "summary" ? "summary" : "summary_large_image",
      title: seo.ogTitle || seo.metaTitle || `${content.hero?.title?.replace(/\n/g, " ") || params.slug} | Pixelogik`,
      description: seo.ogDescription || seo.metaDescription || content.intro?.paragraph1 || "Media Production Services in UAE",
      images: seo.ogImage ? [seo.ogImage] : undefined,
    },
    robots: seo.robots || "index, follow",
  };
}

export default async function ServicePage({ params }: Props) {
  const [content, allServices] = await Promise.all([
    getServiceData(params.slug),
    getServicesList(),
  ]);

  if (content.is_active === false) {
    notFound();
  }

  const { hero, intro, whatWeDo, featured, story, faq, catalog } = content;
  const projectLinkText = intro.projectLinkText || "Discuss Your Project";
  const projectLinkHref = intro.projectLinkHref || "/contact";
  const heroVideo = (hero.videoUrl && hero.videoUrl !== "/videos/hero-bg.mp4")
    ? hero.videoUrl
    : (catalog?.video || hero.videoUrl || "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4");
  // Prefer the frame extracted from the hero video. The card cover is a frame from the showcase video, so use it
  // only when the hero plays that same video, or when the hero video has no automatic thumbnail (never a black screen)
  const vimeoId = (url?: string) => url?.match(/vimeo\.com\/(?:video\/|external\/|progressive_redirect\/playback\/)?(\d{6,})/)?.[1];
  const isSameVideo = heroVideo === catalog?.video || (!!vimeoId(heroVideo) && vimeoId(heroVideo) === vimeoId(catalog?.video));
  const hasAutoThumbnail = !!resolveVideoSource(heroVideo).thumbnailUrl;
  const heroPoster = hero.poster || (isSameVideo || !hasAutoThumbnail ? catalog?.image : "") || "";

  const heroTitle = (hero.title && hero.title.trim()) || (
    catalog?.titlePrimary
      ? `${catalog.titlePrimary}${catalog.titleSecondary ? `\n${catalog.titleSecondary}` : ""}`
      : `${params.slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}\nin UAE`
  );

  const introText = decodeHtmlEntities(
    intro.description
      ? intro.description
          .replace(/<\/p>/gi, "\n\n")
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<[^>]+>/g, "")
      : [intro.paragraph1, intro.paragraph2, intro.paragraph3].filter(Boolean).join("\n\n")
  ).trim();

  // A section is only rendered when it has real content (a title alone is not enough).
  // Tags, &nbsp; and whitespace don't count as content.
  const hasText = (v: unknown) =>
    typeof v === "string" && v.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;|\u00a0|\s/gi, "") !== "";
  const showIntro = hasText(introText);
  const offeringItems = (whatWeDo.items || []).filter(
    (o) => hasText(o.title) || hasText(o.description) || !!o.image || (o.includes && o.includes.length > 0)
  );
  const showWhatWeDo = offeringItems.length > 0;
  const faqItems = (faq?.items || []).filter((f) => hasText(f?.question) && hasText(f?.answer));
  const showFaq = faqItems.length > 0;
  const currentCanonical = normalizeServiceSlug(params.slug);
  const showRemaining = (allServices || []).some(
    (svc) => svc.id && normalizeServiceSlug(svc.id) !== currentCanonical
  );

  const formatHeroTitleHtml = (title: string) => {
    if (!title) return "";
    // If the title contains explicit user breaks or rich markup, preserve it directly
    if (/<br\b|<\/(p|div)>|\r?\n/i.test(title)) {
      return formatRichText(title);
    }
    const clean = title.replace(/(<br\s*\/?>|<div>\s*<br\s*\/?>\s*<\/div>|<div>\s*<\/div>|\s)+$/gi, '');
    const plain = clean.replace(/<[^>]*>/g, " ").trim();
    const words = plain.split(/\s+/).filter(Boolean);
    if (words.length === 5) {
      return `${words.slice(0, 2).join(" ")}<br />${words.slice(2).join(" ")}`;
    }
    return formatRichText(clean);
  };

  // Section above the cards: title on the left, description on the right.
  // Older saved content kept "<Service name> What We Do" in headingTitle, so recover the name from it.
  const legacyHeadingPlain = decodeHtmlEntities((whatWeDo.headingTitle || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
  const legacyServiceName = legacyHeadingPlain.replace(/\s*what we do$/i, "").trim();
  const sectionTitle = hasText(whatWeDo.sectionTitle)
    ? (whatWeDo.sectionTitle as string)
    : legacyServiceName || catalog?.titlePrimary || "";
  const whatWeDoDescription = decodeHtmlEntities(
    whatWeDo.headingDescription
      ? whatWeDo.headingDescription
          .replace(/<\/p>/gi, "\n\n")
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<[^>]+>/g, "")
      : introText
  ).trim();

  // The cards then get a short header (like the Services listing page): "What We Do".
  const cardsHeaderHtml = (() => {
    const plain = decodeHtmlEntities((whatWeDo.headingTitle || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
    if (!plain || /\bwhat we do$/i.test(plain)) return "What We Do";
    return formatRichText(whatWeDo.headingTitle || "");
  })();

  return (
    <main className={styles.page}>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Services", path: "/services" },
            { name: hero.title?.split("\n").join(" ") || params.slug, path: `/services/${params.slug}` },
          ]),
          serviceJsonLd({
            name: hero.title?.split("\n").join(" ") || params.slug,
            description: content.seo?.metaDescription || intro.paragraph1,
            path: `/services/${params.slug}`,
            image: hero.poster,
          }),
        ]}
      />
      {/* ── 1. HERO SECTION ────────────────────────────────── */}
      <section data-hero-section className="relative w-full h-[100dvh] min-[960px]:h-screen flex items-center min-[960px]:items-end justify-center min-[960px]:justify-start overflow-hidden pt-16 min-[960px]:pt-0 pb-12 sm:pb-16 min-[960px]:pb-14 lg:pb-20 bg-[#111]">
        {/* Background Video */}
        <div className="absolute inset-0 z-0">
          <UniversalVideoPlayer
            src={heroVideo}
            poster={heroPoster}
            posterAlt={hero.posterAlt || ""}
            variant="background"
            className="w-full h-full object-cover"
          />
          {/* Dual Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-black/10 pointer-events-none" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 w-full px-5 sm:px-8 min-[960px]:px-10 lg:px-[50px] flex flex-col min-[960px]:flex-row items-center min-[960px]:items-end justify-center min-[960px]:justify-between text-center min-[960px]:text-left gap-6 sm:gap-8 min-[960px]:gap-6 pointer-events-none">
          <h1 
            className="text-white text-[29px] sm:text-5xl md:text-[46px] min-[960px]:text-[48px] min-[1100px]:text-[58px] lg:text-[72px] xl:text-[85px] font-medium leading-[1.08] sm:leading-[1.05] min-[960px]:leading-[1.08] tracking-[-0.035em] min-[960px]:tracking-[-0.04em] whitespace-pre-line font-schibsted-grotesk text-center min-[960px]:text-left drop-shadow-sm pointer-events-auto min-[960px]:mb-[6px]"
            dangerouslySetInnerHTML={{ 
              __html: formatHeroTitleHtml(heroTitle)
            }}
          />
          
          {/* Scroll Indicator Button */}
          <div className="pointer-events-auto shrink-0 flex justify-center min-[960px]:block min-[960px]:mb-[6px]">
            <a 
              href="#content" 
              className="inline-flex items-center justify-center gap-[10px] text-[15px] sm:text-[14px] tracking-[-0.02em] whitespace-nowrap border border-white/20 rounded-[8px] bg-white/[0.09] backdrop-blur-[12px] px-[20px] sm:px-[22px] py-[9px] sm:py-[10px] mt-6 sm:mt-8 min-[960px]:mt-0 text-white font-manrope font-semibold hover:bg-white/20 transition-all cursor-pointer mx-auto min-[960px]:mx-0 active:scale-95 shadow-md"
            >
              <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{hero.scrollIndicator || "Scroll to Explore"}</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── 2. NARRATIVE INTRO SECTION ─────────────────────── */}
      {showIntro && (
      <section id="content" className={styles.intro}>
        <div className={styles.introFrame}>
          {[0, 1, 2, 3].map((corner) => (
            <i key={corner} className={styles.corner} aria-hidden="true" />
          ))}
          <div className={styles.introHeading}>
            <h2 dangerouslySetInnerHTML={{ __html: formatRichText(intro.heading || "") }} />
            <Button
              href={projectLinkHref}
              variant="outline-light"
              size="sm"
              html={projectLinkText}
            />
          </div>
          <div className={styles.introCopy}>
            <ScrollRevealText
              text={introText}
              wordByWord={false}
              revealAll={true}
              startColor="#555555"
              targetColor="#ffffff"
              start="top 90%"
              end="bottom 75%"
              scrub={0.3}
            />
          </div>
        </div>
      </section>
      )}

      {showIntro && showWhatWeDo && <ServicePixelDivider />}

      {/* ── 3. WHAT WE DO (OFFERINGS) ──────────────────────── */}
      {showWhatWeDo && (
      <section className={styles.services} aria-labelledby="service-offerings">
        {(hasText(sectionTitle) || hasText(whatWeDoDescription)) && (
        <div className={styles.sectionHeading} style={{ marginBottom: 70 }}>
          {hasText(sectionTitle) && (
            <h2 dangerouslySetInnerHTML={{ __html: formatRichText(sectionTitle) }} />
          )}
          {hasText(whatWeDoDescription) && (
          <div className={styles.sectionHeadingDescription}>
            <ScrollRevealText
              text={whatWeDoDescription}
              wordByWord={false}
              revealAll={true}
              startColor="#a8a8a8"
              targetColor="#111111"
              lineClassName="leading-inherit"
              start="top 88%"
              end="bottom 72%"
              scrub={0.3}
            />
          </div>
          )}
        </div>
        )}
        <h2
          id="service-offerings"
          className="font-schibsted-grotesk font-medium text-[26px] sm:text-3xl md:text-[38px] leading-[122%] tracking-[-0.02em] text-[#267298] mb-8 sm:mb-12"
          dangerouslySetInnerHTML={{ __html: cardsHeaderHtml }}
        />
        <ServiceCardTransitions key={params.slug} className={cards.cards}>
          {offeringItems.map((offering, index) => (
            <article
              key={offering.id || offering.title || index}
              data-service-card
              style={{ zIndex: index }}
              className={[
                cards.card,
                cards[`tone${index % 3}`],
                index % 2 ? cards.imageRight : "",
              ].join(" ")}
            >
              <div className={cards.cardImage}>
                {offering.image && (
                  <Image
                    src={offering.image}
                    alt={offering.alt?.trim() || decodeHtmlEntities(offering.title?.replace(/<[^>]*>?/gm, "")) || ""}
                    fill
                    sizes="(max-width: 700px) 90vw, 30vw"
                    className="object-cover"
                  />
                )}
              </div>
              <div className={cards.cardCopy} data-card-copy>
                <h3 aria-label={decodeHtmlEntities(offering.title?.replace(/<[^>]*>?/gm, "")) || ""}>
                  {(decodeHtmlEntities(offering.title?.replace(/<[^>]*>?/gm, "")) || "").split(" ").map((word, i) => (
                    <span key={i} aria-hidden="true">
                      <span style={{ display: "inline-block" }}>
                        {Array.from(word).map((letter, j) => (
                          <span key={j} data-card-letter style={{ display: "inline-block" }}>
                            {letter}
                          </span>
                        ))}
                      </span>{" "}
                    </span>
                  ))}
                </h3>
                <ServiceCardDescription html={offering.description || ""} className="whitespace-pre-wrap" />
                {offering.includes && offering.includes.length > 0 && (
                  <div className={cards.includes}>
                    <h4>Includes:</h4>
                    <ul>
                      {offering.includes.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          ))}
        </ServiceCardTransitions>
      </section>
      )}

      {/* ── 4. FEATURED PROJECTS SHOWCASE ──────────────────── */}
      {featured.projects && featured.projects.length > 0 && (
        <ServiceFeaturedShowcase
          headingTitle={featured.headingTitle}
          headingDescription={featured.headingDescription}
          projects={featured.projects}
          ctaText={featured.ctaText}
          ctaLink={featured.ctaLink}
          projectLinkHref={projectLinkHref}
          projectLinkText={projectLinkText}
          sectionClassName={styles.featured}
          headingClassName={styles.sectionHeading}
          ctaClassName={styles.featuredCta}
          projectLinkClassName={styles.projectLink}
        />
      )}

      {/* ── 5. REMAINING SERVICES ──────────────────────────── */}
      {showRemaining && (
        <RemainingServices
          currentSlug={params.slug}
          services={allServices}
          {...(hasText(content.remaining?.title) ? { title: content.remaining!.title } : {})}
          {...(hasText(content.remaining?.subtitle) ? { subtitle: content.remaining!.subtitle } : {})}
        />
      )}

      {/* ── 6. FAQS ────────────────────────────────────────── */}
      {showFaq && (
        <div className={styles.faq}>
          <ServicesFAQ contactHref={projectLinkHref} data={{ ...faq, items: faqItems }} />
        </div>
      )}

      {/* ── 7. STORY / PROJECT INQUIRY SECTION ─────────────── */}
      <StorySection
        id="contact"
        data={await getGlobalCallToAction()}
        inquiryEmail="info@pixelogik.ae"
      />
    </main>
  );
}
