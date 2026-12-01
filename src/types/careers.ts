export interface CareerRoleItem {
  id: string;
  title: string;
  location: string;
  type: string;
  description: string;
  image: string;
  imageAlt?: string;
  isActive?: boolean;
  googleFormUrl?: string;
  formId?: string;
}

export interface CareerStoryItem {
  id: string;
  title: string;
  date: string;
  image: string;
  imageAlt?: string;
  videoUrl?: string;
  category?: string;
  link?: string;
}

export interface CareersStoriesSectionData {
  title?: string;
  subtitle?: string;
  btnText?: string;
  btnLink?: string;
  stories?: CareerStoryItem[];
}

export interface CareersPageData {
  is_active: boolean;
  hero: {
    titlePrefix: string;
    title: string;
    subtitle: string;
    heroImage: string;
    videoUrl?: string;
    heroVideoUrl?: string;
    badgeTag: string;
    badgeText: string;
  };
  rolesSection: {
    titlePrefix: string;
    title: string;
    roles: CareerRoleItem[];
  };
  freelancerSection: {
    title: string;
    subtitle: string;
    btnText: string;
    formId?: string;
  };
  storiesSection?: CareersStoriesSectionData;
  talentPoolSection: {
    titlePrefix: string;
    title: string;
    subtitle: string;
    email: string;
  };
  specialty?: {
    title?: string;
    subtitle?: string;
    btn?: string;
    btn_link?: string;
    btnLink?: string;
    googleFormUrl?: string;
    formId?: string;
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

export const DEFAULT_CAREERS_CONTENT: CareersPageData = {
  is_active: true,
  hero: {
    titlePrefix: "Build",
    title: "Your Career with Pixelogik",
    subtitle: "We're looking for <strong>talented and creative people</strong> to bring fresh ideas to visual storytelling and media production while working on projects across the UAE and beyond.",
    heroImage: "/images/careers/hero-crew.jpg",
    videoUrl: "https://vimeo.com/1192975907",
    heroVideoUrl: "https://vimeo.com/1192975907",
    badgeTag: "Join Our Team",
    badgeText: "Think you’re a great fit for Pixelogik? Explore current opportunities that match your skills and experience. If there’s no suitable opening, share your details with us for future opportunities."
  },
  rolesSection: {
    titlePrefix: "Open",
    title: "Roles",
    roles: [
      {
        id: "producer-director",
        title: "Producer / Creative Director",
        location: "Abu Dhabi",
        type: "Full Time",
        description: "We're looking for a passionate Producer / Creative Director to lead our media projects across the region.",
        image: "/images/careers/role-producer.jpg",
        googleFormUrl: "https://forms.gle/Byx3i6hCbRUaois88",
        formId: "production-team",
        isActive: true
      },
      {
        id: "videographer",
        title: "Videographer",
        location: "Abu Dhabi",
        type: "Full Time",
        description: "Join our creative team as a videographer filming high-end commercials, brand stories, and documentary projects.",
        image: "/images/careers/role-videographer.png",
        googleFormUrl: "https://forms.gle/8FyywHqUBR57EAwB8",
        formId: "photographer-videographer",
        isActive: true
      },
      {
        id: "photographer",
        title: "Photographer",
        location: "Abu Dhabi",
        type: "Full Time",
        description: "Looking for an eye for detail and creative framing to capture striking commercial, event, and portrait photography.",
        image: "/images/careers/role-photographer.png",
        googleFormUrl: "https://forms.gle/8FyywHqUBR57EAwB8",
        formId: "photographer-videographer",
        isActive: true
      },
      {
        id: "video-editor",
        title: "Video Editor",
        location: "Abu Dhabi",
        type: "Full Time",
        description: "Join our post-production crew editing cinematic brand films, high-energy reels, and broadcast-ready content.",
        image: "/images/careers/role-editor.png",
        googleFormUrl: "https://forms.gle/wiMoYCzS9C7U96op6",
        formId: "video-editor",
        isActive: true
      }
    ]
  },
  freelancerSection: {
    title: "Join our Creative Freelancer Community",
    subtitle: "Are you a freelancer? Share your details with us and explore opportunities to collaborate on exciting projects.",
    btnText: "Join Crew",
    formId: "freelancers-circle"
  },
  storiesSection: {
    title: "Stories From Pixelogik",
    subtitle: "A glimpse into the people, projects, and moments behind Pixelogik.<br />See what’s happening beyond the final frame.",
    btnText: "Inside Pixelogik",
    btnLink: "/projects",
    stories: [
      {
        id: "story-1",
        title: "Inside Our Creative Days",
        date: "04 Sep 2026",
        image: "/images/blog/detail/people.jpg",
        category: "Culture",
        link: "/projects"
      },
      {
        id: "story-2",
        title: "On Set with High-End Productions",
        date: "28 Aug 2026",
        image: "/images/blog/detail/bts-crew.jpg",
        category: "Production",
        link: "/projects"
      },
      {
        id: "story-3",
        title: "Crafting Cinematic Stories",
        date: "19 Aug 2026",
        image: "/images/blog/detail/bts-camera.jpg",
        category: "Cinematography",
        link: "/projects"
      },
      {
        id: "story-4",
        title: "Studio Workshops & Innovation",
        date: "08 Aug 2026",
        image: "/images/blog/detail/bts-studio.jpg",
        category: "Studio Life",
        link: "/projects"
      },
      {
        id: "story-5",
        title: "Post-Production & Color Mastery",
        date: "25 Jul 2026",
        image: "/images/blog/detail/bts-monitor.jpg",
        category: "Post Production",
        link: "/projects"
      }
    ]
  },
  talentPoolSection: {
    titlePrefix: "Don't See",
    title: "the Right Role?",
    subtitle: "We're always interested in meeting talented people who can contribute to our team.",
    email: "careers@pixelogik.ae"
  },
  specialty: {
    title: "Join our Creative Freelancer Community",
    subtitle: "Are you a freelancer? Share your details with us and explore opportunities to collaborate on exciting projects.",
    btn: "Join Crew",
    btn_link: "#freelancer",
    googleFormUrl: "https://forms.gle/Y1vjDRh36uTAWx76A",
    formId: "freelancers-circle"
  },
  seo: {
    metaTitle: "Careers | Pixelogik Media Production UAE",
    metaDescription: "Join our creative media production crew in Abu Dhabi and Dubai. Explore open roles for Videographers, Photographers, Video Editors, and Creative Producers.",
    keywords: "Pixelogik Careers, Media Production Jobs UAE, Videographer jobs Abu Dhabi, Photographer jobs UAE, Video Editor Jobs Dubai",
    canonicalUrl: "https://pixelogik.ae/careers",
    ogImage: "/images/careers/hero-crew.jpg",
    robots: "index, follow"
  }
};
