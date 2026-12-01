export type ProjectPhotoItem = {
  id: string;
  image?: string;
  title: string;
  description?: string;
  videoUrl?: string;
  vimeoEmbedUrl?: string;
  thumbnail?: string;
  /** Alternative text for the image / video poster (SEO + accessibility) */
  alt?: string;
};

// Aliases for backwards compatibility
export type StoryPhotoItem = ProjectPhotoItem;

export type ProjectQuestionItem = {
  id: string;
  lead: string;
  rest: string;
  answer: string;
};

export type StoryQuestionItem = ProjectQuestionItem;

export type ProjectDetailPageContent = {
  is_active?: boolean;
  slug: string;
  /** Slug change saved as a draft; applied (URL renamed) when published. */
  pendingSlug?: string;
  overview: {
    introduction: string;
    date: string;
    location: string;
    category: string;
    services: string;
  };
  hero: {
    image: string;
    imageAlt?: string;
  };
  project: {
    title: string;
    shortTitle?: string;
    description?: string;
    logoUrl?: string;
    /** Client name shown with the client logo */
    clientName?: string;
    /** Client name for each logo, same order as `logos` */
    logoNames?: string[];
    logos?: string[];
    introPhotos: string[];
    introPhotosAlt?: string[];
    questions: ProjectQuestionItem[];
  };
  brief: {
    briefText: string;
    challengesList: string[];
  };
  production: {
    approachText: string;
    tags: string[];
  };
  galleries: {
    behindScenesTitle?: string;
    behindScenes: ProjectPhotoItem[];
    finalWorkTitle?: string;
    finalWorkDescriptionTitle?: string;
    finalWorkDescriptionText?: string;
    finalWorkBtnText?: string;
    finalWorkBtnLink?: string;
    finalWork: ProjectPhotoItem[];
    projectGalleryTitle?: string;
    projectGallery: ProjectPhotoItem[];
  };
  inquiry?: {
    title?: string;
    subtitle?: string;
    btnText?: string;
    btnLink?: string;
    videoUrl?: string;
    email?: string;
  };
  seo: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
    canonicalUrl: string;
    ogImage: string;
    robots: string;
    ogTitle?: string;
    ogDescription?: string;
    twitterCard?: string;
  };
};

export type StoryDetailPageContent = ProjectDetailPageContent;

// Blank scaffold: no sample copy or images. Real values come from what the admin saved
// (and, until a detail page is saved, from the matching card in the projects list).
export const getDefaultProjectDetailContent = (slug: string): ProjectDetailPageContent => ({
  is_active: true,
  slug,
  overview: { introduction: "", date: "", location: "", category: "", services: "" },
  hero: { image: "", imageAlt: "" },
  project: {
    title: "",
    shortTitle: "",
    description: "",
    introPhotos: [],
    introPhotosAlt: [],
    questions: [],
  },
  brief: { briefText: "", challengesList: [] },
  production: { approachText: "", tags: [] },
  galleries: {
    behindScenesTitle: "Behind the Scenes",
    behindScenes: [],
    finalWorkTitle: "The Final WORK",
    finalWork: [],
    projectGalleryTitle: "PROJECT GALLERY",
    projectGallery: [],
  },
  inquiry: { title: "", subtitle: "", btnText: "", btnLink: "", videoUrl: "", email: "" },
  seo: {
    metaTitle: "",
    metaDescription: "",
    keywords: "",
    canonicalUrl: "",
    ogImage: "",
    robots: "index, follow",
  },
});

export const getDefaultStoryDetailContent = getDefaultProjectDetailContent;
