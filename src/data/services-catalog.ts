export type ServiceOfferingItem = {
  id: string;
  titlePrimary: string;
  titleSecondary?: string;
  description: string;
  highlightPhrase?: string;
  tags: string[];
  image: string;
  imageAlt?: string;
  video?: string;
  cta?: string;
  ctaLink?: string;
  tag?: string;
  subtitle?: string;
  shortTitle?: string;
};

export const DEFAULT_SERVICES: ServiceOfferingItem[] = [
  {
    id: "video-production",
    titlePrimary: "Video Production",
    titleSecondary: "in UAE",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations, and large-scale initiatives across the UAE and beyond.",
    highlightPhrase: "large-scale initiatives",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
    cta: "Explore Video Production",
    ctaLink: "/services/video-production",
    tag: "Visual · Dynamic",
    shortTitle: "Video"
  },
  {
    id: "photography",
    titlePrimary: "Commercial Photography",
    titleSecondary: "in UAE",
    description: "Create professional imagery that brings your brand to life. We provide dynamic and compelling photography across corporate, commercial, event, exhibition, product, portrait, lifestyle, and architectural photography for marketing and digital platforms.",
    highlightPhrase: "brings your brand to life",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/china.mp4",
    cta: "Explore Photography",
    ctaLink: "/services/photography",
    tag: "Creative · Captivating",
    shortTitle: "Photography"
  },
  {
    id: "productions",
    titlePrimary: "Productions",
    titleSecondary: "",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
    highlightPhrase: "Abu Dhabi, UAE",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/GITEX-2024-WRAPUP-FOR-WEBSITE-REVISED-V4.mp4",
    cta: "Explore Productions",
    ctaLink: "/services/productions",
    tag: "Premium · Cinematic",
    shortTitle: "Productions"
  },
  {
    id: "event-exhibition",
    titlePrimary: "Events & Exhibitions",
    titleSecondary: "in UAE",
    description: "Capture the scale and energy of the moments that define your brand's narrative. We provide professional event and photography coverage for conferences, exhibitions, launches, ceremonies, trade shows, congresses, sports, festivals, and live environment broadcasts.",
    highlightPhrase: "define your brand's narrative",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/06/Soudah-Peaks-Da03_REV.mp4",
    cta: "Explore Event Coverage",
    ctaLink: "/services/event-exhibition",
    tag: "Live · Immersive",
    shortTitle: "Events & Exhibitions"
  },
  {
    id: "live-streaming",
    titlePrimary: "Live Streaming",
    titleSecondary: "in Abu Dhabi",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/03/DAY-5-WRAPUP-Branded-2.mp4",
    cta: "Explore Live Streaming",
    ctaLink: "/services/live-streaming",
    tag: "Broadcast · Real-time",
    shortTitle: "Live Streaming"
  },
  {
    id: "post-production",
    titlePrimary: "Post Production",
    titleSecondary: "in Abu Dhabi",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/03/NCMS_Day01_HD.mp4",
    cta: "Explore Post-Production",
    ctaLink: "/services/post-production",
    tag: "Edit · Color · Sound",
    shortTitle: "Post-Production"
  },
  {
    id: "podcast",
    titlePrimary: "Podcast Production",
    titleSecondary: "in Abu Dhabi",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/gami-day-5.mp4",
    cta: "Explore Podcast Production",
    ctaLink: "/services/podcast",
    tag: "Audio · Storytelling",
    shortTitle: "Podcast Production"
  },
  {
    id: "motion-graphics",
    titlePrimary: "Motion Graphics & Animation",
    titleSecondary: "",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4",
    cta: "Explore Motion Graphics",
    ctaLink: "/services/motion-graphics",
    tag: "Design · Motion",
    shortTitle: "Motion Graphics"
  },
  {
    id: "social-media",
    titlePrimary: "Social Media Content Creation",
    titleSecondary: "in UAE",
    description: "Create engaging visual content built for modern digital audiences. We produce short-form videos, Reels, branded content, and social assets tailored for TikTok, LinkedIn, and other platforms.",
    highlightPhrase: "modern digital audiences",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/china.mp4",
    cta: "Explore Social Media Content",
    ctaLink: "/services/social-media",
    tag: "Social · Viral",
    shortTitle: "Social Media"
  },
  {
    id: "ai-visual",
    titlePrimary: "AI Visual Production",
    titleSecondary: "in Abu Dhabi",
    description: "Pixelogik Media and Advertising provides Photography and Video Production Services in Abu Dhabi, UAE for government entities, businesses, brands, organisations and large-scale initiatives across the UAE and beyond.",
    highlightPhrase: "Photography and Video Production",
    tags: ["CONCEPT DEVELOPMENT", "PRE-PRODUCTION", "FILMING & DIRECTION", "CORPORATE FILMS", "BRAND & PROMOTIONAL FILMS", "EDITING & FINAL DELIVERY"],
    image: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?q=80&w=800&auto=format&fit=crop",
    video: "https://pixelogik.ae/wp-content/uploads/2025/01/GITEX-2024-WRAPUP-FOR-WEBSITE-REVISED-V4.mp4",
    cta: "Explore AI Visual Production",
    ctaLink: "/services/ai-visual",
    tag: "Future · Technology",
    shortTitle: "AI Production"
  }
];
