export interface TeamMember {
  id: string;
  name: string;
  role: string;
  x: string;
  y: string;
  photo: string;
  photoAlt?: string;
  linkedin?: string; // legacy; superseded by socialPlatform + socialUrl
  socialPlatform?: string;
  socialUrl?: string;
}

export interface TeamSlide {
  id: number | string;
  tag: string;
  image: string;
  imageAlt?: string;
  members: TeamMember[];
}

export interface TeamContent {
  titlePrefix?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  slides?: TeamSlide[];
  is_active?: boolean;
}

export const DEFAULT_TEAM_HEADER = {
  titlePrefix: "The People",
  title: "Behind Pixelogik",
  subtitle: "Great productions are built by people with different skills working together.\nOur teams bring together creative thinking, production expertise, technical knowledge and project coordination to take ideas from concept to final delivery",
  imageUrl: "/images/team.png",
};

export const DEFAULT_TEAM_SLIDES: TeamSlide[] = [
  {
    id: 1,
    tag: "Core Leadership & Direction",
    image: "/images/team.png",
    members: [
      { id: "m1", name: "Mohammed Ibrahim", role: "Creative Director", x: "9.5%", y: "49%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m2", name: "Anas Ahmed", role: "Executive Producer", x: "30.5%", y: "20%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m3", name: "Sara Al Nuaimi", role: "Head of Production", x: "47.5%", y: "38%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m4", name: "Rashed Saeed", role: "Lead Cinematographer", x: "63%", y: "24%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m5", name: "Tariq Mansoor", role: "Senior Editor", x: "80%", y: "28%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m6", name: "Bilal Farooq", role: "Visual Effects & 3D", x: "66.5%", y: "57%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
    ],
  },
  {
    id: 2,
    tag: "Production & Creative Media",
    image: "/images/team.png",
    members: [
      { id: "m1", name: "Mohammed Ibrahim", role: "Creative Director", x: "9.5%", y: "49%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m2", name: "Anas Ahmed", role: "Executive Producer", x: "30.5%", y: "20%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m3", name: "Sara Al Nuaimi", role: "Head of Production", x: "47.5%", y: "38%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m4", name: "Rashed Saeed", role: "Lead Cinematographer", x: "63%", y: "24%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m5", name: "Tariq Mansoor", role: "Senior Editor", x: "80%", y: "28%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m6", name: "Bilal Farooq", role: "Visual Effects & 3D", x: "66.5%", y: "57%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
    ],
  },
  {
    id: 3,
    tag: "Post-Production & Operations",
    image: "/images/team.png",
    members: [
      { id: "m1", name: "Mohammed Ibrahim", role: "Creative Director", x: "9.5%", y: "49%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m2", name: "Anas Ahmed", role: "Executive Producer", x: "30.5%", y: "20%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m3", name: "Sara Al Nuaimi", role: "Head of Production", x: "47.5%", y: "38%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m4", name: "Rashed Saeed", role: "Lead Cinematographer", x: "63%", y: "24%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m5", name: "Tariq Mansoor", role: "Senior Editor", x: "80%", y: "28%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
      { id: "m6", name: "Bilal Farooq", role: "Visual Effects & 3D", x: "66.5%", y: "57%", photo: "/images/mhd.png", linkedin: "https://www.linkedin.com/company/pixelogik/" },
    ],
  },
];

export const PRESET_COLORS = [
  { label: "Dark", value: "#111111", class: "bg-[#111111]" },
  { label: "Brand Blue", value: "#267298", class: "bg-[#267298]" },
  { label: "Teal", value: "#1E5A78", class: "bg-[#1E5A78]" },
  { label: "Indigo", value: "#4F46E5", class: "bg-[#4F46E5]" },
  { label: "Rose", value: "#E11D48", class: "bg-[#E11D48]" },
  { label: "Emerald", value: "#059669", class: "bg-[#059669]" },
  { label: "Amber", value: "#D97706", class: "bg-[#D97706]" },
  { label: "Muted", value: "#6B7280", class: "bg-[#6B7280]" },
  { label: "White", value: "#FFFFFF", class: "bg-white border border-gray-300" }
];

export const PRESET_HIGHLIGHTS = [
  { label: "None", value: "transparent", class: "bg-transparent border border-gray-200" },
  { label: "Yellow", value: "#FEF08A", class: "bg-[#FEF08A]" },
  { label: "Cyan", value: "#A5F3FC", class: "bg-[#A5F3FC]" },
  { label: "Green", value: "#BBF7D0", class: "bg-[#BBF7D0]" },
  { label: "Pink", value: "#FBCFE8", class: "bg-[#FBCFE8]" },
  { label: "Lavender", value: "#E0E7FF", class: "bg-[#E0E7FF]" }
];

export const BTN_PRIMARY = "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 cursor-pointer shadow-sm disabled:opacity-50";
export const BTN_PRIMARY_SUCCESS = "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm";
export const BTN_SECONDARY = "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer shadow-xs";
export const BTN_GHOST_EDIT = "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
export const BTN_GHOST_DELETE = "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";
