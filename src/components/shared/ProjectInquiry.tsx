"use client";

import StorySection, { StorySectionProps } from "@/components/shared/StorySection";

export default function ProjectInquiry(props: StorySectionProps) {
  return <StorySection id={props.id || "contact"} inquiryEmail={props.inquiryEmail || "info@pixelogik.ae"} {...props} />;
}

