"use client";

import React from "react";
import ContactHero from "./ContactHero";
import ContactFormSection from "./ContactFormSection";
import ContactSocialSection from "./ContactSocialSection";
import ContactMapSection from "./ContactMapSection";
import type { ContactPageData } from "@/types/contact";
import type { ServiceOfferingItem } from "@/data/services-catalog";
import type { ParsedGoogleForm } from "@/lib/forms/googleFormParser";

interface ContactPageClientProps {
  initialData: ContactPageData;
  services?: ServiceOfferingItem[];
  formSchema?: ParsedGoogleForm | null;
  formSheetName?: string;
}

export default function ContactPageClient({
  initialData,
  services,
  formSchema,
  formSheetName,
}: ContactPageClientProps) {
  const data = initialData;

  return (
    <div className="w-full min-h-screen bg-white text-slate-900 font-dm-sans overflow-x-hidden">
      {/* 1. Hero Section */}
      <ContactHero data={data.hero} />

      {/* 2. Contact Form & Desert Info Card Section */}
      <ContactFormSection
        formSection={data.formSection}
        infoCard={data.infoCard}
        services={services}
        initialFormSchema={formSchema}
        sheetName={formSheetName}
      />

      {/* 3. Follow Pixelogik Social Showcase Section */}
      <ContactSocialSection data={data.socialSection} />

      {/* 4. Find Us in Abu Dhabi Map Section */}
      <ContactMapSection data={data.mapSection} />
    </div>
  );
}


