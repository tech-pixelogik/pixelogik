"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";

export default function Header() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isLightPage =
    pathname === "/careers" ||
    pathname === "/career" ||
    pathname === "/blog" ||
    pathname?.startsWith("/blog/") ||
    pathname === "/stories" ||
    pathname?.startsWith("/stories/") ||
    pathname === "/projects" ||
    pathname?.startsWith("/projects/") ||
    pathname === "/contact" ||
    pathname === "/privacy" ||
    pathname === "/terms";

  useEffect(() => {
    let prevScrolled = false;
    const handleScroll = () => {
      const scrolled = window.scrollY > 40;
      if (scrolled !== prevScrolled) {
        prevScrolled = scrolled;
        setIsScrolled(scrolled);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const warmPortfolioThumbnails = () => {
    if (typeof window === "undefined") return;
    const thumbs = [
      "/images/portfolio/hero-thumb-1.webp",
      "/images/portfolio/hero-thumb-2.webp",
      "/images/portfolio/hero-thumb-3.webp",
      "/images/portfolio/hero-thumb-4.webp",
      "/images/portfolio/hero-thumb-5.webp",
    ];
    thumbs.forEach((src) => {
      const img = new window.Image();
      img.decoding = "sync";
      img.src = src;
      img.decode?.().catch(() => {});
    });
  };

  useEffect(() => {
    const timer = setTimeout(warmPortfolioThumbnails, 600);
    return () => clearTimeout(timer);
  }, []);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Portfolio", href: "/portfolio" },
    { label: "Projects", href: "/projects" },
    { label: "Careers", href: "/careers" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "pointer-events-none pt-3 sm:pt-4 md:pt-4 px-5 sm:px-8 md:px-[50px]"
            : isLightPage
            ? "pointer-events-auto bg-black/95 backdrop-blur-md shadow-sm pt-4 sm:pt-6 md:pt-[30px] pb-4 sm:pb-5 md:pb-6 px-5 sm:px-8 md:px-[50px]"
            : "pointer-events-auto bg-transparent pt-4 sm:pt-6 md:pt-[33px] pb-4 sm:pb-5 md:pb-6 px-5 sm:px-8 md:px-[50px]"
        }`}
      >
        <div
          className={`w-full mx-auto transition-all duration-300 pointer-events-auto ${
            isScrolled
              ? "flex items-center justify-between rounded-[12px] sm:rounded-[14px] border border-white/[0.10] bg-black/65 backdrop-blur-[20px] px-4 sm:px-6 md:px-8 py-3.5 sm:py-4 md:py-[18px] min-h-[58px] sm:min-h-[66px] md:min-h-[72px]"
              : "flex items-center justify-between bg-transparent border-transparent px-0 py-0 shadow-none rounded-none"
          }`}
        >
          {/* Left: Brand Logo */}
          <Link
            href="/"
            className="flex items-center shrink-0 group opacity-95 hover:opacity-100 transition-opacity cursor-pointer relative z-10"
            onClick={(e) => {
              if (pathname === "/") {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            <Image
              src="/images/logo.png"
              alt="Pixelogik Logo"
              width={149}
              height={36}
              className={`h-auto object-contain transition-all duration-300 ${
                isScrolled
                  ? "w-[112px] sm:w-[130px] md:w-[145px] lg:w-[150px]"
                  : "w-[125px] sm:w-[140px] md:w-[155px] lg:w-[160px]"
              }`}
              priority
            />
          </Link>

          {/* Right: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-8 2xl:gap-9 text-[13.5px] xl:text-[14px] font-semibold tracking-wider uppercase font-manrope pointer-events-auto relative z-10">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname?.startsWith(`${link.href}/`);

              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onMouseEnter={link.href === "/portfolio" ? warmPortfolioThumbnails : undefined}
                  onTouchStart={link.href === "/portfolio" ? warmPortfolioThumbnails : undefined}
                  onFocus={link.href === "/portfolio" ? warmPortfolioThumbnails : undefined}
                  className={`transition-colors duration-200 py-2.5 px-1 cursor-pointer select-none ${
                    isActive
                      ? "text-white"
                      : "text-white/85 hover:text-white"
                  }`}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Mobile: Hamburger Menu Toggle Button */}
          <div className="lg:hidden flex items-center shrink-0 relative z-10 pointer-events-auto">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                isScrolled
                  ? "w-9 h-9 sm:w-10 sm:h-10 rounded-[8px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-white/85 hover:text-white"
                  : "w-10 h-10 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20"
              }`}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMobileMenuOpen ? <X size={isScrolled ? 18 : 20} /> : <Menu size={isScrolled ? 18 : 20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden bg-[#0b0c0d]/95 backdrop-blur-2xl flex flex-col justify-between p-6 pt-24 sm:pt-28 text-white animate-in fade-in duration-200 overflow-y-auto">
          {/* Nav List */}
          <div className="flex flex-col gap-5 px-3">
            {navLinks.map((link, idx) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname === link.href || pathname?.startsWith(`${link.href}/`);

              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onMouseEnter={link.href === "/portfolio" ? warmPortfolioThumbnails : undefined}
                  onTouchStart={link.href === "/portfolio" ? warmPortfolioThumbnails : undefined}
                  onFocus={link.href === "/portfolio" ? warmPortfolioThumbnails : undefined}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`text-[18px] sm:text-2xl font-manrope font-medium transition-colors flex items-center justify-between border-b border-white/[0.08] pb-3.5 ${
                    isActive ? "text-[#257399] font-semibold" : "text-white/85 hover:text-white"
                  }`}
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <span>{link.label}</span>
                  <ArrowUpRight size={18} className="text-white/40" />
                </Link>
              );
            })}
          </div>

          {/* Bottom Info in Drawer */}
          <div className="px-3 pt-8 pb-6 flex flex-col items-center gap-3">
            <p className="text-center text-[13px] sm:text-xs text-white/40 font-manrope">
              © {new Date().getFullYear()} Pixelogik Media Production
            </p>
          </div>
        </div>
      )}
    </>
  );
}



