import { cache } from "react";
import JsonLd from "@/components/shared/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createPublicClient } from "@/lib/supabase/server";
import { DEFAULT_CONTACT_CONTENT, ContactPageData, ContactSocialItem } from "@/types/contact";
import { getServicesOfferings } from "@/app/admin/services/actions";
import type { ParsedGoogleForm } from "@/lib/forms/googleFormParser";
import {
  CustomFormSchema,
  DEFAULT_CUSTOM_FORMS,
  convertCustomFormToParsedForm,
} from "@/lib/forms/customFormSchemas";
import { DEFAULT_SERVICES, ServiceOfferingItem } from "@/data/services-catalog";
import ContactPageClient from "@/components/contact/ContactPageClient";

// Cached for up to 60s; admin saves clear it immediately (revalidatePublicSite)
export const revalidate = 60;

const getSupabaseCustomForms = cache(async (): Promise<CustomFormSchema[]> => {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("page_content")
      .select("content")
      .eq("id", "custom_forms")
      .single();

    if (error || !Array.isArray(data?.content?.forms)) {
      return DEFAULT_CUSTOM_FORMS;
    }
    return data.content.forms;
  } catch (err) {
    console.warn("Could not load custom forms for contact page:", err);
    return DEFAULT_CUSTOM_FORMS;
  }
});

const getSupabaseContactContent = cache(async (): Promise<Partial<ContactPageData> | null> => {
  try {
    const supabase = createPublicClient();
    
    // Add a 2.5s timeout race so it never blocks page rendering
    const queryPromise = supabase
      .from("page_content")
      .select("content")
      .eq("id", "contact")
      .single();

    const timeoutPromise = new Promise<{ data: null; error: any }>((resolve) =>
      setTimeout(() => resolve({ data: null, error: new Error("Supabase timeout") }), 2500)
    );

    const res = await Promise.race([queryPromise, timeoutPromise]);
    
    if (res?.data?.content) {
      return res.data.content;
    }
    return null;
  } catch (err) {
    console.warn("Could not fetch contact content from Supabase, using defaults:", err);
    return null;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  let seo = DEFAULT_CONTACT_CONTENT.seo;
  try {
    const content = await getSupabaseContactContent();
    if (content?.seo) {
      seo = { ...DEFAULT_CONTACT_CONTENT.seo, ...content.seo };
    }
  } catch (err) {
    console.error("Error generating contact metadata:", err);
  }

  return {
    title: seo.metaTitle || "Contact Us | Pixelogik Media & Advertising",
    description:
      seo.metaDescription ||
      "Get in touch with Pixelogik Media & Advertising in Abu Dhabi.",
    keywords: seo.keywords
      ? seo.keywords.split(",").map((k: string) => k.trim())
      : undefined,
    alternates: {
      canonical: seo.canonicalUrl || "https://pixelogik.ae/contact",
    },
    openGraph: {
      title: seo.metaTitle || "Contact Us | Pixelogik Media & Advertising",
      description:
        seo.metaDescription ||
        "Get in touch with Pixelogik Media & Advertising in Abu Dhabi.",
      url: seo.canonicalUrl || "https://pixelogik.ae/contact",
      images: seo.ogImage ? [{ url: seo.ogImage }] : [{ url: "/images/contact/desert-card.jpg" }],
    },
    robots: seo.robots || "index, follow",
  };
}

export default async function ContactPage() {
  let pageContent: Partial<ContactPageData> | null = null;
  let services: ServiceOfferingItem[] = DEFAULT_SERVICES;

  try {
    const [contentRes, servicesRes] = await Promise.all([
      getSupabaseContactContent(),
      getServicesOfferings(),
    ]);
    pageContent = contentRes;
    if (servicesRes && servicesRes.length > 0) {
      services = servicesRes;
    }
  } catch (err) {
    console.error("Error loading contact page content:", err);
  }

  const content: Partial<ContactPageData> = pageContent || {};

  // Check if page is explicitly deactivated
  if (content.is_active === false) {
    notFound();
  }

  // Deep merge with DEFAULT_CONTACT_CONTENT
  const mergedData: ContactPageData = {
    is_active: content.is_active ?? DEFAULT_CONTACT_CONTENT.is_active,
    hero: {
      ...DEFAULT_CONTACT_CONTENT.hero,
      ...(content.hero || {}),
    },
    formSection: {
      ...DEFAULT_CONTACT_CONTENT.formSection,
      ...(content.formSection || {}),
    },
    infoCard: {
      ...DEFAULT_CONTACT_CONTENT.infoCard,
      ...(content.infoCard || {}),
    },
    socialSection: {
      ...DEFAULT_CONTACT_CONTENT.socialSection,
      ...(content.socialSection || {}),
      instagramCard: {
        ...DEFAULT_CONTACT_CONTENT.socialSection.instagramCard,
        ...(content.socialSection?.instagramCard || {}),
      },
      socials: (() => {
        const list: ContactSocialItem[] =
          Array.isArray(content.socialSection?.socials)
            ? content.socialSection.socials
            : DEFAULT_CONTACT_CONTENT.socialSection.socials;
        return list;
      })(),
    },
    mapSection: {
      ...DEFAULT_CONTACT_CONTENT.mapSection,
      ...(content.mapSection || {}),
      locationCard: {
        ...DEFAULT_CONTACT_CONTENT.mapSection.locationCard,
        ...(content.mapSection?.locationCard || {}),
      },
    },
    seo: {
      ...DEFAULT_CONTACT_CONTENT.seo,
      ...(content.seo || {}),
    },
  };

  const forms = await getSupabaseCustomForms();
  const targetFormId = mergedData.formSection?.formId || "contact-cta";
  const customForm =
    forms.find((f) => f.id === targetFormId) ||
    DEFAULT_CUSTOM_FORMS.find((f) => f.id === targetFormId) ||
    null;
  const formSchema: ParsedGoogleForm | null = customForm ? convertCustomFormToParsedForm(customForm) : null;

  return (
    <>
    <JsonLd data={breadcrumbJsonLd([{ name: "Contact", path: "/contact" }])} />
    <ContactPageClient
      initialData={mergedData}
      services={services}
      formSchema={formSchema}
      formSheetName={customForm?.sheetName}
    />
    </>
  );
}


