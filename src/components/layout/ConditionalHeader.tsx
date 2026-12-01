"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";

export default function ConditionalHeader() {
  const pathname = usePathname();
  
  // Hide header on admin and login pages
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/login")) {
    return null;
  }
  
  return <Header />;
}
