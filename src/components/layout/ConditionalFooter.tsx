"use client";

import { usePathname } from "next/navigation";
import Footer from "./Footer";

type ContactProps = { contactAddress?: string; contactEmail?: string; contactPhone?: string };

export default function ConditionalFooter(props: ContactProps) {
  const pathname = usePathname();
  
  // Hide footer on admin and login pages
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/login")) {
    return null;
  }
  
  return <Footer key={pathname} {...props} />;
}

