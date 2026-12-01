import type { ReactNode } from "react";

export const SOCIAL_ICON_COLOR = "#1D5172";

export type SocialPlatform =
  | "website"
  | "vimeo"
  | "youtube"
  | "behance"
  | "instagram"
  | "linkedin";

export const SOCIAL_PLATFORMS: {
  value: SocialPlatform;
  label: string;
  description: string;
  placeholder: string;
}[] = [
  { value: "website", label: "Website", description: "Personal website or portfolio link", placeholder: "https://www.example.com" },
  { value: "vimeo", label: "Vimeo", description: "Vimeo profile or showreel", placeholder: "https://vimeo.com/username" },
  { value: "youtube", label: "YouTube", description: "YouTube channel", placeholder: "https://www.youtube.com/@channel" },
  { value: "behance", label: "Behance", description: "Behance portfolio", placeholder: "https://www.behance.net/username" },
  { value: "instagram", label: "Instagram", description: "Instagram profile", placeholder: "https://www.instagram.com/username/" },
  { value: "linkedin", label: "LinkedIn", description: "LinkedIn profile", placeholder: "https://www.linkedin.com/in/username/" },
];

const DEFAULT_SOCIAL_URL = "https://www.linkedin.com/company/pixelogik/";

interface MemberSocialFields {
  socialPlatform?: string;
  socialUrl?: string;
  linkedin?: string; // legacy field, read as a LinkedIn URL
}

export function getSocialPlatformLabel(platform: SocialPlatform) {
  return SOCIAL_PLATFORMS.find((p) => p.value === platform)?.label || "Profile";
}

/** Resolves a member's social link, falling back to the legacy `linkedin` field. */
export function getMemberSocial(member: MemberSocialFields): { platform: SocialPlatform; url: string } {
  const isKnown = SOCIAL_PLATFORMS.some((p) => p.value === member.socialPlatform);
  const platform = isKnown ? (member.socialPlatform as SocialPlatform) : "linkedin";
  const url = (member.socialUrl ?? member.linkedin ?? "").trim();
  return { platform, url };
}

export function getMemberSocialHref(member: MemberSocialFields) {
  return getMemberSocial(member).url || DEFAULT_SOCIAL_URL;
}

const GLYPHS: Record<SocialPlatform, ReactNode> = {
  linkedin: (
    <path
      fill="#FFFFFF"
      d="M7.12 5.25a1.62 1.62 0 1 0 0 3.24 1.62 1.62 0 0 0 0-3.24zm-1.37 4.88h2.75V19H5.75v-8.87zm4.38 0h2.64v1.22h.04c.37-.7 1.27-1.44 2.62-1.44 2.8 0 3.32 1.84 3.32 4.24V19h-2.75v-4.14c0-.99-.02-2.26-1.38-2.26-1.38 0-1.59 1.08-1.59 2.19V19h-2.75v-8.87z"
    />
  ),
  instagram: (
    <g fill="none" stroke="#FFFFFF" strokeWidth="1.7">
      <rect x="5.75" y="5.75" width="12.5" height="12.5" rx="3.6" />
      <circle cx="12" cy="12" r="3" />
      <circle cx="15.7" cy="8.3" r="0.55" fill="#FFFFFF" strokeWidth="0.6" />
    </g>
  ),
  vimeo: (
    <path
      fill="#FFFFFF"
      transform="translate(5 5.5) scale(0.5833)"
      d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197c1.185-1.044 2.351-2.084 3.501-3.128C5.08 2.701 6.266 1.984 7.055 1.91c1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.507.539 2.45 1.131 3.674 1.776 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.868 3.434-5.757 6.762-5.637 2.473.06 3.628 1.664 3.493 4.797l-.013.01z"
    />
  ),
  youtube: (
    <g>
      <rect x="4.5" y="7" width="15" height="10" rx="3" fill="#FFFFFF" />
      <path d="M10.6 9.6v4.8l4.1-2.4z" fill={SOCIAL_ICON_COLOR} />
    </g>
  ),
  behance: (
    <path
      fill="#FFFFFF"
      transform="translate(5 5) scale(0.5833)"
      d="M16.969 16.927a2.561 2.561 0 0 0 1.901.677 2.501 2.501 0 0 0 1.531-.475c.362-.235.636-.584.779-.99h2.585a5.091 5.091 0 0 1-1.9 2.896 5.292 5.292 0 0 1-3.091.88 5.839 5.839 0 0 1-2.284-.433 4.871 4.871 0 0 1-1.723-1.211 5.657 5.657 0 0 1-1.08-1.874 7.057 7.057 0 0 1-.383-2.393c-.005-.8.129-1.595.396-2.349a5.313 5.313 0 0 1 5.088-3.604 4.87 4.87 0 0 1 2.376.563c.661.362 1.231.87 1.668 1.485a6.2 6.2 0 0 1 .943 2.133c.194.821.263 1.666.205 2.508h-7.699c-.063.79.184 1.574.688 2.187ZM6.947 4.084a8.065 8.065 0 0 1 1.928.198 4.29 4.29 0 0 1 1.49.638c.418.303.748.711.958 1.182.241.579.357 1.203.341 1.83a3.506 3.506 0 0 1-.506 1.961 3.726 3.726 0 0 1-1.503 1.287 3.588 3.588 0 0 1 2.027 1.437c.464.747.697 1.615.67 2.494a4.593 4.593 0 0 1-.423 2.032 3.945 3.945 0 0 1-1.163 1.413 5.114 5.114 0 0 1-1.683.807 7.135 7.135 0 0 1-1.928.259H0V4.084h6.947Zm-.235 12.9c.308.004.616-.029.916-.099a2.18 2.18 0 0 0 .766-.332c.228-.158.411-.371.534-.619.142-.317.208-.663.191-1.009a2.08 2.08 0 0 0-.642-1.715 2.618 2.618 0 0 0-1.696-.505h-3.54v4.279h3.471Zm13.635-5.967a2.13 2.13 0 0 0-1.654-.619 2.336 2.336 0 0 0-1.163.259 2.474 2.474 0 0 0-.738.62 2.359 2.359 0 0 0-.396.792c-.074.239-.12.485-.137.734h4.769a3.239 3.239 0 0 0-.679-1.785l-.002-.001Zm-13.813-.648a2.254 2.254 0 0 0 1.423-.433c.399-.355.607-.88.56-1.413a1.916 1.916 0 0 0-.178-.891 1.298 1.298 0 0 0-.495-.533 1.851 1.851 0 0 0-.711-.274 3.966 3.966 0 0 0-.835-.073H3.241v3.631h3.293v-.014ZM21.62 5.122h-5.976v1.527h5.976V5.122Z"
    />
  ),
  website: (
    <g fill="none" stroke="#FFFFFF" strokeWidth="1.5">
      <circle cx="12" cy="12" r="6.5" />
      <ellipse cx="12" cy="12" rx="2.8" ry="6.5" />
      <path d="M5.5 12h13" />
    </g>
  ),
};

/** Brand-colored (#1D5172) rounded-square icon for a team member's social platform. */
export function SocialIcon({
  platform,
  className = "w-6 h-6",
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="24" height="24" rx="4.5" fill={SOCIAL_ICON_COLOR} />
      {GLYPHS[platform]}
    </svg>
  );
}

const LINE_GLYPHS: Record<SocialPlatform, ReactNode> = {
  website: (
    <>
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 2.75a13.5 13.5 0 0 0 0 18.5 13.5 13.5 0 0 0 0-18.5" />
      <path d="M2.75 12h18.5" />
    </>
  ),
  vimeo: (
    <path d="M2.75 8.6l1.1 1.45c1.05-.75 1.85-1.15 2.35-.6.85.95 2.05 6.7 3.05 8.65 1 1.95 2.65 1.6 3.75.4 3.05-3.25 7.15-7.65 8.05-11.4.75-3.15-1.4-4.15-3.5-3.75-2.05.4-3.45 2.05-4.05 4.25 1.2-.6 2.65-.6 2.45 1-.2 1.4-2.55 5-3.35 4.8-.8-.2-1.4-4.6-2-6.7-.6-2.05-1.6-2.6-3-2.2-1.3.4-3.35 2.8-4.85 4.1z" />
  ),
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
  behance: (
    <>
      <path d="M2.75 6.5h4.75a2.75 2.75 0 0 1 0 5.5H2.75zM2.75 12h5.25a2.75 2.75 0 0 1 0 5.5H2.75z" />
      <path d="M14.25 14.25h6.75a3.4 3.4 0 1 0-1 2.4" />
      <path d="M15 7.75h4.75" />
    </>
  ),
  instagram: (
    <>
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
};

/** Outline icon (currentColor) matching the lucide line style used across the admin. */
export function SocialLineIcon({
  platform,
  size = 16,
  className = "",
}: {
  platform: SocialPlatform;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {LINE_GLYPHS[platform]}
    </svg>
  );
}
