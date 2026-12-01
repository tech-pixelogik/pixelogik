export interface ContactSocialItem {
  id: string;
  name: string;
  platform: 'instagram' | 'youtube' | 'facebook' | 'linkedin' | 'vimeo' | 'tiktok' | 'twitter' | 'threads';
  url: string;
  followers?: string;
  handle?: string;
  image?: string;
  /** Alt text for the card image */
  imageAlt?: string;
  /** Profile photo shown in the card header */
  avatar?: string;
  /** Alt text for the profile photo */
  avatarAlt?: string;
  likes?: string;
  comments?: string;
  caption?: string;
}

export interface ContactPageData {
  is_active: boolean;
  hero: {
    titlePrefix: string;
    title: string;
    subtitle: string;
    btnText: string;
  };
  formSection: {
    googleFormUrl?: string;
    formId?: string;
    projectTypes?: string[];
    submitBtnText: string;
  };
  infoCard: {
    tag: string;
    companyName: string;
    locationSub: string;
    addressLabel: string;
    addressValue: string;
    emailLabel: string;
    emailValue: string;
    phoneLabel: string;
    phoneValue: string;
    bgImage: string;
    bgImageAlt?: string;
  };
  socialSection: {
    titlePrefix: string;
    title: string;
    subtitle: string;
    instagramCard: {
      tag: string;
      image: string;
      handle: string;
      caption: string;
      likes: string;
      comments: string;
      postUrl: string;
    };
    socials: ContactSocialItem[];
  };
  mapSection: {
    titlePrefix: string;
    title: string;
    btnText: string;
    directionsUrl: string;
    locationCard: {
      buildingName: string;
      companyName: string;
      address: string;
      image: string;
      imageAlt?: string;
      mapsUrl: string;
    };
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
    canonicalUrl: string;
    ogImage: string;
    robots: string;
  };
}

export const DEFAULT_CONTACT_CONTENT: ContactPageData = {
  is_active: true,
  hero: {
    titlePrefix: "Let's",
    title: "Create Something Together",
    subtitle: "Tell us what you're looking to create. From video production and photography to event coverage and digital content, our team is ready to discuss your project.",
    btnText: "Get In Touch",
  },
  formSection: {
    googleFormUrl: "",
    formId: "contact-cta",
    projectTypes: [
      "Video Production & Brand Films",
      "Photography & Visual Storytelling",
      "High-End Commercials",
      "Corporate & Documentary Films",
      "Events & Exhibitions Coverage",
      "Post-Production, VFX & Color Grading",
      "Podcast Production",
      "AI Visual Production & Creatives",
      "General Project Discussion",
    ],
    submitBtnText: "Send Request",
  },
  infoCard: {
    tag: "[ FIND US ]",
    companyName: "PIXELOGIK MEDIA & ADVERTISING",
    locationSub: "Abu Dhabi, United Arab Emirates",
    addressLabel: "[ADDRESS]",
    addressValue: "Lamar Tower Al Nahyan E25",
    emailLabel: "[EMAIL ID]",
    emailValue: "connect@pixelogik.ae",
    phoneLabel: "[PHONE]",
    phoneValue: "+971 50 736 6245",
    bgImage: "/images/contact/desert-card.jpg",
  },
  socialSection: {
    titlePrefix: "Follow",
    title: "Pixelogik",
    subtitle: "Follow our latest productions, projects and creative work.",
    instagramCard: {
      tag: "[ Instagram ]",
      image: "/images/contact/team-instagram.jpg",
      handle: "@pixelogik",
      caption: "Behind the lens with the Pixelogik production crew on set in Abu Dhabi.",
      likes: "1.2k",
      comments: "48",
      postUrl: "https://www.instagram.com/pixelogik",
    },
    socials: [
      { id: "insta-1", name: "Instagram (@pixelogik)", platform: "instagram", url: "https://www.instagram.com/pixelogik", handle: "@pixelogik" },
      { id: "insta-2", name: "Instagram Films (@pixelogik.films)", platform: "instagram", url: "https://www.instagram.com/pixelogik.films", handle: "@pixelogik.films" },
      { id: "insta-3", name: "Instagram Studios (@pixelogik.studios)", platform: "instagram", url: "https://www.instagram.com/pixelogik.studios", handle: "@pixelogik.studios" },
      { id: "li", name: "LinkedIn", platform: "linkedin", url: "https://www.linkedin.com/company/pixelogik/", handle: "Pixelogik" },
      { id: "yt", name: "YouTube", platform: "youtube", url: "https://www.youtube.com/@pixelogik", handle: "@pixelogik" },
      { id: "vimeo", name: "Vimeo", platform: "vimeo", url: "https://vimeo.com/pixelogik", handle: "Pixelogik" },
      { id: "fb", name: "Facebook", platform: "facebook", url: "https://www.facebook.com/pixelogik", handle: "Pixelogik Media & Advertising" },
      { id: "tt", name: "TikTok", platform: "tiktok", url: "https://www.tiktok.com/@pixelogik", handle: "@pixelogik" },
      { id: "tw", name: "Twitter / X", platform: "twitter", url: "https://x.com/pixelogik", handle: "@pixelogik" },
      { id: "threads", name: "Threads", platform: "threads", url: "https://www.threads.net/@pixelogik", handle: "@pixelogik" },
    ],
  },
  mapSection: {
    titlePrefix: "Find Us in",
    title: "Abu Dhabi",
    btnText: "Get Directions",
    directionsUrl: "https://maps.app.goo.gl/ZZquess5cxijQZdLA",
    locationCard: {
      buildingName: "Lamar Tower",
      companyName: "Pixelogik Media & Advertising",
      address: "Lamar Tower, Level 08, Al Nahyan (E25), Abu Dhabi, United Arab Emirates",
      image: "/images/blog/detail/bts-studio.jpg",
      mapsUrl: "https://maps.app.goo.gl/ZZquess5cxijQZdLA",
    },
  },
  seo: {
    metaTitle: "Contact Us | Pixelogik Media & Advertising Abu Dhabi",
    metaDescription: "Get in touch with Pixelogik Media Production in Abu Dhabi. Let's create your next video production, commercial film, or photography campaign.",
    keywords: "Contact Pixelogik, Media Production Abu Dhabi, Videographer Contact UAE, Commercial Film Studio Abu Dhabi, Hire Video Production Crew UAE",
    canonicalUrl: "https://pixelogik.ae/contact",
    ogImage: "/images/contact/desert-card.jpg",
    robots: "index, follow",
  },
};
