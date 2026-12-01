export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  client: string;
  image: string;
  imageAlt?: string;
  slug: string;
  description: string;
  isFeatured?: boolean;
  showOnHomepage?: boolean;
  badge?: string;
}

// Alias for backwards compatibility
export type BlogStoryItem = ProjectItem;

// No built-in sample projects: everything shown comes from what is saved in the admin.
export const DEFAULT_PROJECTS: ProjectItem[] = [];

export const DEFAULT_BLOG_STORIES = DEFAULT_PROJECTS;
