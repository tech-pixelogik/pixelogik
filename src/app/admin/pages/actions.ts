'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { recordAuditLog, getFriendlyPageInfo } from '@/lib/cms/auditLogger'

export async function getPagesStatus() {
  const supabase = createClient()
  
  // Only the visibility flags are needed here, so select them via JSON paths
  // instead of downloading every page's full content blob.
  const { data, error } = await supabase
    .from('page_content')
    .select('id, updated_at, is_active:content->is_active, clients_active:content->clients->is_active, team_active:content->team->is_active, story_active:content->story->is_active')
    .in('id', ['homepage', 'about', 'services', 'portfolio', 'careers', 'blog', 'stories', 'projects', 'contact', 'call-to-action', 'privacy', 'terms'])

  if (error) {
    console.error('Error fetching pages status:', error)
  }

  const pagesMap = ((data || []) as any[]).reduce((acc, row) => {
    acc[row.id] = {
      content: {
        is_active: row.is_active,
        clients: { is_active: row.clients_active },
        team: { is_active: row.team_active },
        story: { is_active: row.story_active },
      },
      updated_at: row.updated_at
    }
    return acc
  }, {} as Record<string, any>)

  const home = pagesMap['homepage'] || {}
  const about = pagesMap['about'] || {}
  const services = pagesMap['services'] || {}
  const portfolio = pagesMap['portfolio'] || {}
  const careers = pagesMap['careers'] || {}
  const projects = pagesMap['projects'] || pagesMap['stories'] || pagesMap['blog'] || {}
  const stories = pagesMap['stories'] || pagesMap['blog'] || {}
  const blog = pagesMap['blog'] || {}
  const contact = pagesMap['contact'] || {}
  const cta = pagesMap['call-to-action'] || {}
  const privacy = pagesMap['privacy'] || {}
  const terms = pagesMap['terms'] || {}

  return {
    homepage: {
      status: home.content?.is_active ?? true,
      updatedAt: home.updated_at || null
    },
    clients: {
      status: home.content?.clients?.is_active ?? true,
      updatedAt: home.updated_at || null // clients is part of homepage
    },
    about: {
      status: about.content?.is_active ?? true,
      updatedAt: about.updated_at || null
    },
    team: {
      status: about.content?.team?.is_active ?? true,
      updatedAt: about.updated_at || null // team is part of about
    },
    services: {
      status: services.content?.is_active ?? true,
      updatedAt: services.updated_at || null
    },
    portfolio: {
      status: portfolio.content?.is_active ?? true,
      updatedAt: portfolio.updated_at || null
    },
    careers: {
      status: careers.content?.is_active ?? true,
      updatedAt: careers.updated_at || null
    },
    projects: {
      status: projects.content?.is_active ?? true,
      updatedAt: projects.updated_at || null
    },
    stories: {
      status: stories.content?.is_active ?? true,
      updatedAt: stories.updated_at || null
    },
    blog: {
      status: blog.content?.is_active ?? true,
      updatedAt: blog.updated_at || null
    },
    contact: {
      status: contact.content?.is_active ?? true,
      updatedAt: contact.updated_at || null
    },
    privacy: {
      status: privacy.content?.is_active ?? true,
      updatedAt: privacy.updated_at || null
    },
    terms: {
      status: terms.content?.is_active ?? true,
      updatedAt: terms.updated_at || null
    },
    'call-to-action': {
      status: cta.content?.is_active ?? home.content?.story?.is_active ?? true,
      updatedAt: cta.updated_at || home.updated_at || null
    }
  }
}

export async function togglePageStatus(pageId: string, currentStatus: boolean) {
  const supabase = createClient()
  
  if (pageId === 'clients') {
    const { data } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'homepage')
      .single()
      
    const content = data?.content || {}
    if (!content.clients) content.clients = {}
    content.clients.is_active = !currentStatus
    
    await supabase
      .from('page_content')
      .update({ content })
      .eq('id', 'homepage')
  } else if (pageId === 'team') {
    const { data } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'about')
      .single()
      
    const content = data?.content || {}
    if (!content.team) content.team = {}
    content.team.is_active = !currentStatus
    
    await supabase
      .from('page_content')
      .update({ content })
      .eq('id', 'about')
  } else if (pageId === 'call-to-action') {
    // Read both records together, then write both together
    const [{ data: ctaData }, { data: homeData }] = await Promise.all([
      supabase
        .from('page_content')
        .select('content')
        .eq('id', 'call-to-action')
        .single(),
      supabase
        .from('page_content')
        .select('content')
        .eq('id', 'homepage')
        .single(),
    ])

    const ctaContent = ctaData?.content || {}
    ctaContent.is_active = !currentStatus

    // Also sync with homepage story is_active if it exists
    const writes: PromiseLike<unknown>[] = [
      supabase
        .from('page_content')
        .upsert({ id: 'call-to-action', content: ctaContent }, { onConflict: 'id' }),
    ]
    if (homeData?.content?.story) {
      homeData.content.story.is_active = !currentStatus
      writes.push(
        supabase
          .from('page_content')
          .update({ content: homeData.content })
          .eq('id', 'homepage')
      )
    }
    await Promise.all(writes)
  } else {
    const isProjectOrStory = pageId === 'projects' || pageId === 'stories' || pageId === 'blog';
    const targetId = isProjectOrStory ? 'projects' : pageId;
    
    // Get current content
    let { data } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', targetId)
      .single()
      
    if (!data?.content && isProjectOrStory) {
      const fallback = await supabase
        .from('page_content')
        .select('content')
        .eq('id', 'stories')
        .single()
      data = fallback.data;
    }

    const content = data?.content || {}
    content.is_active = !currentStatus
    
    // For projects this writes 'projects', which every reader prefers over
    // the legacy 'stories'/'blog' records
    await supabase
      .from('page_content')
      .upsert({ id: targetId, content }, { onConflict: 'id' })
  }

  const pageInfo = getFriendlyPageInfo(pageId);
  const newStatus = !currentStatus;
  recordAuditLog(
    {
      pageId,
      page: pageInfo.name,
      path: pageInfo.url,
      action: 'STATUS_TOGGLE',
      summary: `${pageInfo.name}: Visibility toggled to ${newStatus ? 'Active' : 'Hidden'}`,
      details: {
        changedFields: [
          {
            field: `${pageInfo.name} › Active Status`,
            path: 'is_active',
            oldValue: currentStatus ? 'Active' : 'Hidden',
            newValue: newStatus ? 'Active' : 'Hidden',
            type: 'modified',
          },
        ],
        mode: 'publish',
      },
    },
    supabase
  ).catch((e) => console.warn('Audit log failed for togglePageStatus:', e));

  revalidatePublicSite()
}
