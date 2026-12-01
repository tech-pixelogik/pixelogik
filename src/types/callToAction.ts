export interface CallToActionData {
  title?: string;
  subtitle?: string;
  btnText?: string;
  btnLink?: string;
  videoUrl?: string;
  poster?: string;
  posterAlt?: string;
  googleFormUrl?: string;
  formId?: string;
  email?: string;
  footerAddress?: string;
  footerEmail?: string;
  footerPhone?: string;
  /** Site-wide favicon URL; empty falls back to DEFAULT_FAVICON. */
  favicon?: string;
}

export const DEFAULT_FAVICON = "/images/icon.webp";

export const DEFAULT_GLOBAL_CTA: CallToActionData = {
  title: "Have a Story to Tell?",
  subtitle: "From a single production to a large-scale campaign or event, let's create visual content that connects.",
  btnText: "Contact Us",
  btnLink: "/contact",
  videoUrl: "https://player.vimeo.com/progressive_redirect/playback/1215468057/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=faab7e23303d8558b7cad5caffb1e04da5fccca06f7ea2094851532ee81a9a98",
  poster: "",
  googleFormUrl: "https://forms.gle/mCzTCavo3K6AVMM86",
  formId: "contact-cta",
  email: "hello@pixelogik.ae",
  footerAddress: "Lamar Tower - L5\nAl Nahyan E25\nAbu Dhabi, UAE",
  footerEmail: "connect@pixelogik.ae",
  footerPhone: "+971 50 736 6245"
};
