import Link from "next/link";
import AnimatedFooterLogo from "./AnimatedFooterLogo";
import { DEFAULT_GLOBAL_CTA } from "@/types/callToAction";

interface IconProps {
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
}

interface FooterProps {
  isHomepage?: boolean;
  contactAddress?: string;
  contactEmail?: string;
  contactPhone?: string;
}


const Instagram = ({ className = "" }: IconProps) => (
  <svg width="19" height="19" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <g clipPath="url(#clip0_278_2156)">
      <path d="M9.5026 6.33203C8.66275 6.33203 7.8573 6.66566 7.26343 7.25953C6.66957 7.85339 6.33594 8.65885 6.33594 9.4987C6.33594 10.3386 6.66957 11.144 7.26343 11.7379C7.8573 12.3317 8.66275 12.6654 9.5026 12.6654C10.3425 12.6654 11.1479 12.3317 11.7418 11.7379C12.3356 11.144 12.6693 10.3386 12.6693 9.4987C12.6693 8.65885 12.3356 7.85339 11.7418 7.25953C11.1479 6.66566 10.3425 6.33203 9.5026 6.33203Z" fill="#42728A"/>
      <path fillRule="evenodd" clipRule="evenodd" d="M5.7 0C4.18827 0 2.73845 0.600534 1.66949 1.66949C0.600534 2.73845 0 4.18827 0 5.7L0 13.3C0 14.8117 0.600534 16.2616 1.66949 17.3305C2.73845 18.3995 4.18827 19 5.7 19H13.3C14.8117 19 16.2616 18.3995 17.3305 17.3305C18.3995 16.2616 19 14.8117 19 13.3V5.7C19 4.18827 18.3995 2.73845 17.3305 1.66949C16.2616 0.600534 14.8117 0 13.3 0L5.7 0ZM5.06667 9.5C5.06667 8.32421 5.53375 7.19657 6.36516 6.36516C7.19657 5.53375 8.32421 5.06667 9.5 5.06667C10.6758 5.06667 11.8034 5.53375 12.6348 6.36516C13.4663 7.19657 13.9333 8.32421 13.9333 9.5C13.9333 10.6758 13.4663 11.8034 12.6348 12.6348C11.8034 13.4663 10.6758 13.9333 9.5 13.9333C8.32421 13.9333 7.19657 13.4663 6.36516 12.6348C5.53375 11.8034 5.06667 10.6758 5.06667 9.5ZM13.9333 5.06667H15.2V3.8H13.9333V5.06667Z" fill="#42728A"/>
    </g>
    <defs>
      <clipPath id="clip0_278_2156">
        <rect width="19" height="19" fill="white"/>
      </clipPath>
    </defs>
  </svg>
);

const Youtube = ({ className = "" }: IconProps) => (
  <svg width="23" height="16" viewBox="0 0 23 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M21.9434 2.50195C22.4355 4.22461 22.4355 7.91602 22.4355 7.91602C22.4355 7.91602 22.4355 11.5664 21.9434 13.3301C21.6973 14.3145 20.918 15.0527 19.9746 15.2988C18.2109 15.75 11.2383 15.75 11.2383 15.75C11.2383 15.75 4.22461 15.75 2.46094 15.2988C1.51758 15.0527 0.738281 14.3145 0.492188 13.3301C0 11.5664 0 7.91602 0 7.91602C0 7.91602 0 4.22461 0.492188 2.50195C0.738281 1.51758 1.51758 0.738281 2.46094 0.492188C4.22461 0 11.2383 0 11.2383 0C11.2383 0 18.2109 0 19.9746 0.492188C20.918 0.738281 21.6973 1.51758 21.9434 2.50195ZM8.94141 11.2383L14.7656 7.91602L8.94141 4.59375V11.2383Z" fill="#42728A"/>
  </svg>
);

const Facebook = ({ className = "" }: IconProps) => (
  <svg width="19" height="19" viewBox="0 0 19 19" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M16.4062 0C17.4727 0 18.375 0.902344 18.375 1.96875V16.4062C18.375 17.5137 17.4727 18.375 16.4062 18.375H10.7461V12.1406H13.125L13.5762 9.1875H10.7461V7.30078C10.7461 6.48047 11.1562 5.70117 12.4277 5.70117H13.6992V3.19922C13.6992 3.19922 12.5508 2.99414 11.4023 2.99414C9.10547 2.99414 7.58789 4.42969 7.58789 6.97266V9.1875H5.00391V12.1406H7.58789V18.375H1.96875C0.861328 18.375 0 17.5137 0 16.4062V1.96875C0 0.902344 0.861328 0 1.96875 0H16.4062Z" fill="#42728A"/>
  </svg>
);

const Linkedin = ({ className = "" }: IconProps) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" fill="#42728A"/>
  </svg>
);

const Vimeo =({ className = "" }: IconProps) => (
  <svg width="20" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M22.396 7.164c-.093 2.026-1.507 4.798-4.245 8.32C15.323 19.16 12.93 21 10.97 21c-1.214 0-2.24-1.12-3.079-3.359-.56-2.052-1.119-4.105-1.68-6.158-.62-2.3-1.29-3.45-2.01-3.45-.156 0-.7.327-1.633.981L1.4 7.398C2.583 6.355 3.828 5.39 5.137 4.502c1.774-1.182 3.093-1.804 3.957-1.867 2.053-.186 3.32.997 3.801 3.55.56 3.031.963 4.92 1.209 5.666.685 2.457 1.463 3.686 2.336 3.686.684 0 1.523-.996 2.518-2.99.995-1.99 1.523-3.235 1.586-3.733.125-.996-.28-1.494-1.213-1.494-.467 0-1.01.109-1.633.327.964-3.158 2.801-4.704 5.51-4.64 2.022.062 2.978 1.396 2.868 4.004z" fill="#42728A"/>
  </svg>
);

export default function Footer({
  isHomepage,
  contactAddress = DEFAULT_GLOBAL_CTA.footerAddress,
  contactEmail = DEFAULT_GLOBAL_CTA.footerEmail,
  contactPhone = DEFAULT_GLOBAL_CTA.footerPhone,
}: FooterProps = {}) {
  const addressLines = (contactAddress || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const email = (contactEmail || "").trim();
  const phone = (contactPhone || "").trim();
  return (
    <footer id="footer" className="bg-white pt-16 md:pt-20 pb-6 overflow-hidden">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-5 sm:gap-x-8 gap-y-8 sm:gap-y-10 mb-12 md:mb-20">
          {/* Sitemap */}
          <div>
            <h3 className="text-[#1E5A78] font-semibold mb-3 sm:mb-6 font-[var(--font-manrope)] text-[15.5px] sm:text-[17px] leading-[1.22] tracking-[-0.01em]">Sitemap</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[#090909] text-[14px] sm:text-[17px] font-normal font-[var(--font-manrope)] leading-[1.3] sm:leading-[1.22] tracking-[-0.01em]">
              <li><Link href="/" className="hover:text-[#1E5A78] transition-colors">Home</Link></li>
              <li><Link href="/about" className="hover:text-[#1E5A78] transition-colors">About</Link></li>
              <li><Link href="/services" className="hover:text-[#1E5A78] transition-colors">Services</Link></li>
              <li><Link href="/portfolio" onMouseEnter={() => {
                if (typeof window === "undefined") return;
                ["/images/portfolio/hero-thumb-1.webp", "/images/portfolio/hero-thumb-2.webp", "/images/portfolio/hero-thumb-3.webp", "/images/portfolio/hero-thumb-4.webp", "/images/portfolio/hero-thumb-5.webp"].forEach(src => {
                  const img = new window.Image(); img.decoding = "sync"; img.src = src; img.decode?.().catch(() => {});
                });
              }} onTouchStart={() => {
                if (typeof window === "undefined") return;
                ["/images/portfolio/hero-thumb-1.webp", "/images/portfolio/hero-thumb-2.webp", "/images/portfolio/hero-thumb-3.webp", "/images/portfolio/hero-thumb-4.webp", "/images/portfolio/hero-thumb-5.webp"].forEach(src => {
                  const img = new window.Image(); img.decoding = "sync"; img.src = src; img.decode?.().catch(() => {});
                });
              }} className="hover:text-[#1E5A78] transition-colors">Portfolio</Link></li>
              <li><Link href="/projects" className="hover:text-[#1E5A78] transition-colors">Projects</Link></li>
            </ul>
          </div>
          
          {/* Services 1 */}
          <div>
            <h3 className="text-[#1E5A78] font-semibold mb-3 sm:mb-6 font-[var(--font-manrope)] text-[15.5px] sm:text-[17px] leading-[1.22] tracking-[-0.01em]">Services</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[#090909] text-[14px] sm:text-[17px] font-normal font-[var(--font-manrope)] leading-[1.3] sm:leading-[1.22] tracking-[-0.01em]">
              <li><Link href="/services/video-production" className="hover:text-[#1E5A78] transition-colors">Video Production</Link></li>
              <li><Link href="/services/photography" className="hover:text-[#1E5A78] transition-colors">Photography</Link></li>
              <li><Link href="/services/productions" className="hover:text-[#1E5A78] transition-colors">Productions</Link></li>
              <li><Link href="/services/events-exhibitions" className="hover:text-[#1E5A78] transition-colors">Events &amp; Exhibitions</Link></li>
              <li><Link href="/services/live-streaming" className="hover:text-[#1E5A78] transition-colors">Live Streaming</Link></li>
            </ul>
          </div>

          {/* Services 2 */}
          <div>
            <h3 className="text-[#1E5A78] font-semibold mb-3 sm:mb-6 font-[var(--font-manrope)] text-[15.5px] sm:text-[17px] leading-[1.22] tracking-[-0.01em]">Services</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[#090909] text-[14px] sm:text-[17px] font-normal font-[var(--font-manrope)] leading-[1.3] sm:leading-[1.22] tracking-[-0.01em]">
              <li><Link href="/services/post-production" className="hover:text-[#1E5A78] transition-colors">Post-Production</Link></li>
              <li><Link href="/services/podcast-production" className="hover:text-[#1E5A78] transition-colors">Podcast Production</Link></li>
              <li><Link href="/services/motion-graphics" className="hover:text-[#1E5A78] transition-colors">Motion Graphics</Link></li>
              <li><Link href="/services/content-creation" className="hover:text-[#1E5A78] transition-colors">Content Creation</Link></li>
              <li><Link href="/services/ai-visual-production" className="hover:text-[#1E5A78] transition-colors">AI Visual Production</Link></li>
            </ul>
          </div>

          {/* Additional */}
          <div>
            <h3 className="text-[#1E5A78] font-semibold mb-3 sm:mb-6 font-[var(--font-manrope)] text-[15.5px] sm:text-[17px] leading-[1.22] tracking-[-0.01em]">Additional</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[#090909] text-[14px] sm:text-[17px] font-normal font-[var(--font-manrope)] leading-[1.3] sm:leading-[1.22] tracking-[-0.01em]">
              <li><Link href="/careers" className="hover:text-[#1E5A78] transition-colors">Careers</Link></li>
              <li><Link href="/services#faq" className="hover:text-[#1E5A78] transition-colors">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-[#1E5A78] transition-colors">Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-[#1E5A78] transition-colors">Privacy</Link></li>
              <li><Link href="/terms" className="hover:text-[#1E5A78] transition-colors">Terms</Link></li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h3 className="text-[#1E5A78] font-semibold mb-3 sm:mb-6 font-[var(--font-manrope)] text-[15.5px] sm:text-[17px] leading-[1.22] tracking-[-0.01em]">Contact Details</h3>
            <ul className="space-y-2 sm:space-y-2.5 text-[#090909] text-[14px] sm:text-[17px] font-normal font-[var(--font-manrope)] leading-[1.3] sm:leading-[1.22] tracking-[-0.01em] break-words">
              {addressLines.map((line, i) => <li key={i}>{line}</li>)}
              {email && <li><a href={`mailto:${email}`} className="hover:text-[#1E5A78] transition-colors break-all">{email}</a></li>}
              {phone && <li><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:text-[#1E5A78] transition-colors whitespace-nowrap">{phone}</a></li>}
            </ul>
          </div>
        </div>

        {/* Separator and Bottom Bar */}
        <div className="border-t border-gray-200 pt-6 pb-8 flex flex-col sm:flex-row justify-between items-center gap-4 sm:gap-6">
          <div className="flex items-center text-[#1E5A78] gap-[30px] h-[22px]">
            <Link href="https://www.instagram.com/pixelogik/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:opacity-80 transition-opacity flex items-center justify-center">
              <Instagram />
            </Link>
            <Link href="https://vimeo.com/pixelogik" target="_blank" rel="noopener noreferrer" aria-label="Vimeo" className="hover:opacity-80 transition-opacity flex items-center justify-center">
              <Vimeo />
            </Link>
            <Link href="https://www.youtube.com/@pixelogik" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:opacity-80 transition-opacity flex items-center justify-center">
              <Youtube />
            </Link>
            <Link href="https://www.facebook.com/pixelogik/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:opacity-80 transition-opacity flex items-center justify-center">
              <Facebook />
            </Link>
            <Link href="https://www.linkedin.com/company/pixelogik/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="hover:opacity-80 transition-opacity flex items-center justify-center">
              <Linkedin />
            </Link>
          </div>
          <p className="text-[#000000] font-medium font-[var(--font-manrope)] text-[13.5px] sm:text-[16px] text-center sm:text-right leading-[1.22] tracking-[-0.01em]">© {new Date().getFullYear()} Pixelogik, All Rights Reserved</p>
        </div>

        {/* PIXELOGIK Wordmark */}
        <AnimatedFooterLogo />
      </div>
    </footer>

  );
}
