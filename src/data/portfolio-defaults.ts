export interface PortfolioShowcaseItem {
  id: number | string;
  title: string;
  client: string;
  category: string;
  subcategory: string;
  /** All sub-categories the item belongs to (subcategory = first, kept for compatibility) */
  subcategories?: string[];
  image?: string;
  /** Alternative text for the image / video poster (SEO + accessibility) */
  alt?: string;
  videoUrl?: string;
  cols?: number;
  heightClass?: string;
  addToHome?: boolean;
}

export const DEFAULT_SUBCATEGORIES_BY_TYPE: Record<string, string[]> = {
  Photography: [
    "Corporates & Brands",
    "Events & Exhibitions",
    "Architecture & Cityscapes",
    "Festivals & Concerts",
    "Commercial & Lifestyle",
  ],
  Videos: [
    "Commercial & Lifestyle",
    "Events & Exhibitions",
    "Corporates & Brands",
    "Government & Defense",
    "Festivals & Concerts",
  ],
  "Ai Creatives": [
    "AI Visual Production",
    "Motion & Digital Art",
    "Virtual Environments",
    "Corporates & Brands",
    "Events & Exhibitions",
  ],
  Productions: [
    "Commercial Film",
    "Brand Anthem",
    "Live Production",
    "Stage Production",
    "Aerial Defense",
    "Exhibition Show",
  ],
  "High-end productions": [
    "Commercial Film",
    "Brand Anthem",
    "Live Production",
    "Stage Production",
    "Aerial Defense",
    "Exhibition Show",
  ],
};

export const DEFAULT_SHOWCASE_ITEMS: PortfolioShowcaseItem[] = [
  // ── AI Creatives ──
  {
    id: 101,
    title: "Zenith GT3 – Spirit of the Blade",
    client: "Porsche Middle East",
    category: "Ai Creatives",
    subcategory: "Virtual Environments",
    image: "/ai/ai-porsche-gt3-samurai-torii.jpg",
    videoUrl: "",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 102,
    title: "Nocturne Luxury – Phantom in the Rain",
    client: "Rolls-Royce Motor Cars",
    category: "Ai Creatives",
    subcategory: "Motion & Digital Art",
    image: "/ai/ai-rolls-royce-twilight-rain.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 103,
    title: "Equine & Engineering – Raw Power",
    client: "BMW Group Middle East",
    category: "Ai Creatives",
    subcategory: "AI Visual Production",
    image: "/ai/ai-dark-horse-automotive-mist.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 104,
    title: "Botanical Drift – Electric Flora",
    client: "BMW Concept Studio",
    category: "Ai Creatives",
    subcategory: "Virtual Environments",
    image: "/ai/ai-bmw-coupe-blue-forest.jpg",
    videoUrl: "",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 105,
    title: "Autumn Crimson – GT Heritage",
    client: "Porsche Club UAE",
    category: "Ai Creatives",
    subcategory: "AI Visual Production",
    image: "/ai/ai-porsche-911-purple-autumn.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 106,
    title: "Parisian Pulse – Midnight Hypercar",
    client: "Corvette Performance",
    category: "Ai Creatives",
    subcategory: "Motion & Digital Art",
    image: "/ai/ai-corvette-zr1-paris-night.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },

  // ── Photography ──
  {
    id: 201,
    title: "Arabian Gulf Coastal Chase",
    client: "Abu Dhabi Maritime",
    category: "Photography",
    subcategory: "Commercial & Lifestyle",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 202,
    title: "SanDisk Connected Moments",
    client: "Western Digital / SanDisk",
    category: "Photography",
    subcategory: "Commercial & Lifestyle",
    image: "/img/photo-lifestyle-commercial-friends.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 203,
    title: "High-Key Studio Production Rig",
    client: "Pixelogik Master Studio",
    category: "Photography",
    subcategory: "Corporates & Brands",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 204,
    title: "Horizon Expedition – Golden Hour",
    client: "UAE Tourism Board",
    category: "Photography",
    subcategory: "Architecture & Cityscapes",
    image: "/img/photo-photographer-silhouette-sunset.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 205,
    title: "Floral Lens Perspective",
    client: "Dubai Culture",
    category: "Photography",
    subcategory: "Events & Exhibitions",
    image: "/img/photo-woman-photographer-flowers.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 206,
    title: "Zero Gravity Creative Campaign",
    client: "Nikon Middle East",
    category: "Photography",
    subcategory: "Commercial & Lifestyle",
    image: "/img/photo-levitating-nikon-camera-forest.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 207,
    title: "Optics & Precision Gear Showcase",
    client: "Canon Professional Services",
    category: "Photography",
    subcategory: "Corporates & Brands",
    image: "/img/photo-canon-dslr-prime-lenses.jpg",
    videoUrl: "",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },

  // ── Videos ──
  {
    id: 301,
    title: "Neon Nightlife & Dynamic Cinema",
    client: "ADNEC Live Experiences",
    category: "Videos",
    subcategory: "Events & Exhibitions",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 302,
    title: "Arena Live Multi-Cam Broadcast",
    client: "Department of Culture & Tourism",
    category: "Videos",
    subcategory: "Festivals & Concerts",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 1,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },

  // ── Productions ──
  {
    id: 401,
    title: "Immersive Stage Experience & Lighting",
    client: "ADNEC Services",
    category: "Productions",
    subcategory: "Live Production",
    image: "/img/photo-studio-lighting-backdrop.jpg",
    videoUrl: "/vid/video-gimbal-operator-event-production.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
  {
    id: 402,
    title: "Grand Summit Live Arena Production",
    client: "Abu Dhabi Government Entity",
    category: "Productions",
    subcategory: "Stage Production",
    image: "/img/photo-coastal-sunset-speedboat-aerial.jpg",
    videoUrl: "/vid/video-live-broadcast-camera-stage.mp4",
    cols: 2,
    heightClass: "h-[180px] sm:h-[210px] md:h-[240px] lg:h-[265px] xl:h-[285px]",
  },
];
