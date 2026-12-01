'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { DEFAULT_PROJECTS, ProjectItem } from '@/data/projects-page-defaults'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'
import { seoFromFormData } from '@/lib/seo/seo'

export async function getProjectsContent() {
  try {
    const supabase = createClient()
    
    let { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'projects')
      .single()

    if (error || !data?.content) {
      const fallbackStories = await supabase
        .from('page_content')
        .select('content')
        .eq('id', 'stories')
        .single()
      data = fallbackStories.data
      error = fallbackStories.error
    }

    if (error || !data?.content) {
      const fallbackBlog = await supabase
        .from('page_content')
        .select('content')
        .eq('id', 'blog')
        .single()
      data = fallbackBlog.data
      error = fallbackBlog.error
    }
      
    if (error || !data?.content) {
      console.warn('Projects content record not found or error, using defaults')
      return null
    }
    
    return resolveDraft(data?.content)
  } catch (err) {
    console.error('Exception fetching projects content:', err)
    return null
  }
}

export async function saveProjectsContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // Fetch existing content to preserve properties like is_active
  // (legacy 'stories'/'blog' only if 'projects' doesn't exist yet)
  const projectsRes = await supabase.from('page_content').select('content').eq('id', 'projects').single()
  let existingData: any = projectsRes.data
  if (!existingData) {
    const [storiesRes, blogRes] = await Promise.all([
      supabase.from('page_content').select('content').eq('id', 'stories').single(),
      supabase.from('page_content').select('content').eq('id', 'blog').single(),
    ])
    existingData = storiesRes.data || blogRes.data || {}
  }
  const is_active = existingData?.content?.is_active ?? true

  // 1. Intro Section
  const introTitle = (formData.get('introTitle') as string) || 'Projects'
  const introDescription = (formData.get('introDescription') as string) || ''

  // 2. Featured / Spotlight Project
  const existingFeatured = existingData?.content?.featured || {}
  const featuredBadge = (formData.get('featuredBadge') as string) || existingFeatured.badge || 'Latest Projects'
  const featuredCategory = (formData.get('featuredCategory') as string) || existingFeatured.category || 'Projects'
  const featuredTitle = (formData.get('featuredTitle') as string) || existingFeatured.title || 'Creating Event Experiences That Stay With Your Audience'
  const featuredClient = (formData.get('featuredClient') as string) || existingFeatured.client || '12 June 2026'
  const featuredImage = (formData.get('featuredImage') as string) || existingFeatured.image || '/images/blog/featured.jpg'
  const featuredSlug = (formData.get('featuredSlug') as string) || existingFeatured.slug || 'creating-event-experiences'

  const featured = {
    badge: featuredBadge,
    category: featuredCategory,
    title: featuredTitle,
    client: featuredClient,
    image: featuredImage,
    slug: featuredSlug
  }

  // 3. Projects Section Header (Projects items are managed in /admin/projects)
  const projectsSectionTitle = (formData.get('projectsSectionTitle') as string) || (formData.get('storiesSectionTitle') as string) || 'Latest Projects'
  const projectsSectionDescription = (formData.get('projectsSectionDescription') as string) || (formData.get('storiesSectionDescription') as string) || ''

  const existingSection = existingData?.content?.projectsSection || existingData?.content?.storiesSection || {}
  const projects: ProjectItem[] =
    (existingSection.projects && Array.isArray(existingSection.projects) && existingSection.projects.length > 0)
      ? existingSection.projects
      : (existingSection.stories && Array.isArray(existingSection.stories) && existingSection.stories.length > 0)
        ? existingSection.stories
        : DEFAULT_PROJECTS

  // 4. Contact / Inquiry Section ("Bottom Call-to-Action Banner")
  const existingInquiry = existingData?.content?.inquiry || {}
  const inquiryTitle = (formData.get('inquiryTitle') as string) || existingInquiry.title || 'Have a Story to Tell?'
  const inquirySubtitle = (formData.get('inquirySubtitle') as string) || existingInquiry.subtitle || "From a single production to a large-scale campaign or event, let's create visual content that connects."
  const inquiryBtnText = (formData.get('inquiryBtnText') as string) || existingInquiry.btnText || existingInquiry.btn_text || 'Contact Us'
  const inquiryBtnLink = (formData.get('inquiryBtnLink') as string) || existingInquiry.btnLink || existingInquiry.btn_link || '/contact'
  const inquiryVideoUrl = (formData.get('inquiryVideoUrl') as string) || existingInquiry.videoUrl || existingInquiry.video_url || 'https://vimeo.com/1192975907'

  const content: Record<string, any> = {
    is_active,
    intro: {
      title: introTitle,
      description: introDescription
    },
    featured,
    projectsSection: {
      title: projectsSectionTitle,
      description: projectsSectionDescription,
      projects
    },
    storiesSection: {
      title: projectsSectionTitle,
      description: projectsSectionDescription,
      stories: projects
    },
    inquiry: {
      title: inquiryTitle,
      subtitle: inquirySubtitle,
      btnText: inquiryBtnText,
      btnLink: inquiryBtnLink || '/contact',
      videoUrl: inquiryVideoUrl || '/videos/hero-bg.mp4'
    }
  }

  content.seo = seoFromFormData(formData, existingData?.content?.draft?.seo ?? existingData?.content?.seo)

  try {
    // Every reader prefers 'projects' over the legacy 'stories'/'blog' records
    const inlineError = inlineMediaError(content)
    if (inlineError) return { success: false, error: inlineError }

    const { error, draftSavedAt } = await persistPageContent(supabase, 'projects', content, mode, existingData?.content)

    if (error) {
      console.error('Error saving projects content:', error.message)
      return { success: false, error: error.message }
    }

    if (mode === 'publish') revalidatePublicSite()
    return { draftSavedAt, success: true, error: undefined as string | undefined }
  } catch (err: any) {
    console.error('Exception in saveProjectsContent:', err)
    return { success: false, error: err?.message || 'Server error while saving projects content' }
  }
}

// Aliases for backwards compatibility
export const getBlogContent = getProjectsContent;
export const saveBlogContent = saveProjectsContent;
