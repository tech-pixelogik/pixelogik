"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Props = { phone?: string };

const DEFAULT_PHONE = "+971 50 736 6245";

/**
 * Sticky WhatsApp button (bottom-right, brand dark blue).
 * Hidden while any element marked with `data-hero-section` is in view
 * (home, services, about and service-detail heroes) and on admin/login pages.
 */
export default function WhatsAppButton({ phone }: Props) {
  const pathname = usePathname();
  const [heroInView, setHeroInView] = useState(true);

  const isExcluded = pathname?.startsWith("/admin") || pathname?.startsWith("/login");

  useEffect(() => {
    if (isExcluded) return;
    const check = () => {
      let inView = false;
      const vh = window.innerHeight;
      // Hidden only on the opening full-screen video of each hero: from the top of the
      // hero until it has scrolled ~40% of a screen. (Pinned heroes are measured by
      // their pin-spacer, since the hero itself stays fixed while the page scrolls.)
      document.querySelectorAll("[data-hero-section]").forEach((el) => {
        const target = el.closest(".pin-spacer") || el;
        const rect = target.getBoundingClientRect();
        if (rect.top > -vh * 0.4 && rect.bottom > 80) inView = true;
      });
      // Also hide while the footer is on screen
      const footer = document.getElementById("footer");
      if (footer && footer.getBoundingClientRect().top < vh) inView = true;
      setHeroInView(inView);
    };
    // Cheap enough (a few elements) to run directly on every scroll event
    const schedule = check;

    check();
    // Heroes can mount after a route change and scroll events can be coalesced
    // by smooth-scroll/pinning libraries, so also re-check on a light interval.
    const settle = window.setInterval(check, 300);

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.clearInterval(settle);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname, isExcluded]);

  if (isExcluded) return null;

  const number = (phone || DEFAULT_PHONE).replace(/\D/g, "");

  return (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noopener noreferrer"
      data-whatsapp-button
      aria-label="Chat with us on WhatsApp"
      aria-hidden={heroInView}
      tabIndex={heroInView ? -1 : 0}
      className={`fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-[90] w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#1D5172] text-white shadow-[0_8px_24px_rgba(29,81,114,0.35)] flex items-center justify-center hover:bg-[#267298] hover:scale-110 active:scale-95 transition-all duration-300 ${
        heroInView ? "opacity-0 scale-75 pointer-events-none" : "opacity-100 scale-100"
      }`}
    >
      <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7" fill="currentColor" aria-hidden="true">
        <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.84 9.84 0 0 0 19.08 4.9 9.83 9.83 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23z" fillRule="evenodd" />
      </svg>
    </a>
  );
}
