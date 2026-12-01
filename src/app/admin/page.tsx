import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import {
  Layers,
  Sparkles,
  FileText,
  FolderKanban,
  ExternalLink,
  ArrowUpRight,
  CheckCircle2,
  Building2,
  Pencil,
  Eye,
  ShieldCheck,
  Zap,
  Users,
  Briefcase,
  Mail,
  Megaphone,
  History
} from 'lucide-react'
import { DEFAULT_SHOWCASE_ITEMS } from '@/data/portfolio-defaults'
import { DEFAULT_SERVICES } from '@/data/services-catalog'
import { DEFAULT_PROJECTS } from '@/data/projects-page-defaults'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const supabase = createClient()

  // Fetch only the specific necessary page records for dashboard metrics and status
  // avoiding unbounded scans or full database table dumps.
  const targetIds = [
    'homepage',
    'services',
    'portfolio',
    'projects',
    'stories',
    'blog',
    'about',
    'careers',
    'contact',
    'call-to-action'
  ]

  // Select only the flags and item lists the dashboard reads (via JSON paths)
  // rather than every page's full content blob.
  const { data: pageRows } = await supabase
    .from('page_content')
    .select(
      'id, updated_at, is_active:content->is_active, clients_active:content->clients->is_active, team_active:content->team->is_active, story_active:content->story->is_active, showcase_items:content->showcase->items, service_items:content->services->items, project_items:content->projectsSection->projects, story_items:content->storiesSection->stories'
    )
    .in('id', targetIds)

  const pagesMap = ((pageRows || []) as any[]).reduce((acc, row) => {
    acc[row.id] = {
      content: {
        is_active: row.is_active,
        clients: { is_active: row.clients_active },
        team: { is_active: row.team_active },
        story: { is_active: row.story_active },
        showcase: { items: row.showcase_items },
        services: { items: row.service_items },
        projectsSection: { projects: row.project_items },
        storiesSection: { stories: row.story_items },
      },
      updated_at: row.updated_at,
    }
    return acc
  }, {} as Record<string, { content: any; updated_at?: string }>)

  // Real Portfolio Stats
  const portfolioContent = pagesMap['portfolio']?.content || {}
  const portfolioItems =
    portfolioContent.showcase?.items &&
    Array.isArray(portfolioContent.showcase.items) &&
    portfolioContent.showcase.items.length > 0
      ? portfolioContent.showcase.items
      : DEFAULT_SHOWCASE_ITEMS
  const portfolioCount = portfolioItems.length

  // Real Services Stats
  const servicesContent = pagesMap['services']?.content || {}
  const serviceItems =
    servicesContent.services?.items &&
    Array.isArray(servicesContent.services.items) &&
    servicesContent.services.items.length > 0
      ? servicesContent.services.items
      : DEFAULT_SERVICES
  const servicesCount = serviceItems.length

  // Real Projects Stats
  const projectsContent =
    pagesMap['projects']?.content ||
    pagesMap['stories']?.content ||
    pagesMap['blog']?.content ||
    {}
  const projectItems =
    projectsContent.projectsSection?.projects &&
    Array.isArray(projectsContent.projectsSection.projects) &&
    projectsContent.projectsSection.projects.length > 0
      ? projectsContent.projectsSection.projects
      : projectsContent.storiesSection?.stories &&
        Array.isArray(projectsContent.storiesSection.stories) &&
        projectsContent.storiesSection.stories.length > 0
      ? projectsContent.storiesSection.stories
      : DEFAULT_PROJECTS
  const projectsCount = projectItems.length

  // Complete List of Managed CMS Pages & Sections
  const homeData = pagesMap['homepage']
  const aboutData = pagesMap['about']
  const ctaData = pagesMap['call-to-action']

  const cmsPages = [
    {
      id: 'homepage',
      name: 'Homepage',
      path: '/',
      editHref: '/admin/pages/homepage',
      icon: FolderKanban,
      isActive: homeData?.content?.is_active ?? true,
      updatedAt: homeData?.updated_at,
      detail: 'Hero, Showreel, Stats & Pillars',
    },
    {
      id: 'services',
      name: 'Services',
      path: '/services',
      editHref: '/admin/services',
      icon: Sparkles,
      isActive: pagesMap['services']?.content?.is_active ?? true,
      updatedAt: pagesMap['services']?.updated_at,
      detail: `${servicesCount} Active Core Capabilities`,
    },
    {
      id: 'portfolio',
      name: 'Portfolio',
      path: '/portfolio',
      editHref: '/admin/portfolio',
      icon: Layers,
      isActive: pagesMap['portfolio']?.content?.is_active ?? true,
      updatedAt: pagesMap['portfolio']?.updated_at,
      detail: `${portfolioCount} Showcase Productions`,
    },
    {
      id: 'projects',
      name: 'Projects',
      path: '/projects',
      editHref: '/admin/projects',
      icon: FileText,
      isActive:
        pagesMap['projects']?.content?.is_active ??
        pagesMap['stories']?.content?.is_active ??
        pagesMap['blog']?.content?.is_active ??
        true,
      updatedAt:
        pagesMap['projects']?.updated_at ||
        pagesMap['stories']?.updated_at ||
        pagesMap['blog']?.updated_at,
      detail: `${projectsCount} Published Projects`,
    },
    {
      id: 'about',
      name: 'About Us',
      path: '/about',
      editHref: '/admin/pages/about',
      icon: Users,
      isActive: aboutData?.content?.is_active ?? true,
      updatedAt: aboutData?.updated_at,
      detail: 'Company Story, Values & Timeline',
    },
    {
      id: 'clients',
      name: 'Clients & Brands',
      path: '/about#clients',
      editHref: '/admin/clients',
      icon: Building2,
      isActive: homeData?.content?.clients?.is_active ?? true,
      updatedAt: homeData?.updated_at,
      detail: 'Partner & Trust Logo Showcase',
    },
    {
      id: 'team',
      name: 'Team Members',
      path: '/about#team',
      editHref: '/admin/team',
      icon: Users,
      isActive: aboutData?.content?.team?.is_active ?? true,
      updatedAt: aboutData?.updated_at,
      detail: 'Leadership & Creative Roster',
    },
    {
      id: 'careers',
      name: 'Careers',
      path: '/careers',
      editHref: '/admin/careers',
      icon: Briefcase,
      isActive: pagesMap['careers']?.content?.is_active ?? true,
      updatedAt: pagesMap['careers']?.updated_at,
      detail: 'Open Roles & Freelance Talent',
    },
    {
      id: 'contact',
      name: 'Contact',
      path: '/contact',
      editHref: '/admin/pages/contact',
      icon: Mail,
      isActive: pagesMap['contact']?.content?.is_active ?? true,
      updatedAt: pagesMap['contact']?.updated_at,
      detail: 'Inquiries, Map & Office Details',
    },
    {
      id: 'call-to-action',
      name: 'Call to Action',
      path: '/#contact',
      editHref: '/admin/call-to-action',
      icon: Megaphone,
      isActive: ctaData?.content?.is_active ?? homeData?.content?.story?.is_active ?? true,
      updatedAt: ctaData?.updated_at || homeData?.updated_at,
      detail: 'Global Project Inquiry Banner',
    },
  ]

  const activePagesCount = cmsPages.filter((p) => p.isActive).length
  const isPageActive = (id: string) => cmsPages.find((p) => p.id === id)?.isActive ?? true
  const portfolioActive = isPageActive('portfolio')
  const servicesActive = isPageActive('services')
  const projectsActive = isPageActive('projects')

  return (
    <div className="max-w-7xl mx-auto space-y-10 font-dm-sans animate-in fade-in duration-500 relative pb-12">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6">
        <div>
          <h1 
            className="text-[22px] sm:text-3xl font-bold text-zinc-950 tracking-tighter"
            style={{ fontFamily: "var(--font-schibsted-grotesk)" }}
          >
            Overview
          </h1>
          <p className="text-[15px] sm:text-sm font-medium text-zinc-500">
            Real-time management for Pixelogik website content and dynamic showcases.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 bg-white text-zinc-800 border border-zinc-200 px-4 py-2.5 rounded-xl text-[15px] sm:text-sm font-medium hover:bg-zinc-50 hover:border-zinc-300 transition-all shadow-sm"
          >
            <Eye size={16} className="text-zinc-500" />
            <span>View Live Site</span>
            <ExternalLink size={13} className="text-zinc-400 ml-0.5" />
          </Link>
          <Link
            href="/admin/portfolio"
            className="flex items-center gap-2 bg-[#267298] text-white px-5 py-2.5 rounded-xl text-[15px] sm:text-sm font-semibold hover:bg-[#1a4f6a] hover:shadow-[0_8px_20px_rgba(38,114,152,0.25)] hover:-translate-y-0.5 transition-all shadow-sm"
          >
            <Zap size={16} />
            <span>Manage Content</span>
          </Link>
        </div>
      </div>

      {/* Real Dynamic Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Metric 1: Portfolio */}
        <Link 
          href="/admin/portfolio"
          className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-3xl relative overflow-hidden group hover:bg-white hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-300 block"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 flex items-center justify-center text-[#267298] border border-sky-100/50 group-hover:scale-105 transition-transform">
              <Layers size={18} strokeWidth={2.5} />
            </div>
            <ArrowUpRight size={18} className="text-zinc-300 group-hover:text-[#267298] transition-colors" />
          </div>
          <h3 className="text-zinc-500 text-[13px] sm:text-xs font-semibold uppercase tracking-wider mb-1">Portfolio Items</h3>
          <p className="text-[22px] sm:text-3xl font-bold text-zinc-900 tracking-tight mb-3">{portfolioCount}</p>
          {portfolioActive ? (
            <div className="flex items-center gap-1.5 text-[#267298] text-[13px] sm:text-xs font-bold bg-[#267298]/10 px-2.5 py-1 rounded-lg w-fit">
              <CheckCircle2 size={13} strokeWidth={2.5} />
              <span>Active Showcase</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-zinc-500 text-[13px] sm:text-xs font-bold bg-zinc-100 px-2.5 py-1 rounded-lg w-fit">
              <span>Page Hidden</span>
            </div>
          )}
        </Link>

        {/* Metric 2: Services */}
        <Link 
          href="/admin/services"
          className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-3xl relative overflow-hidden group hover:bg-white hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-300 block"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-600 border border-violet-100/50 group-hover:scale-105 transition-transform">
              <Sparkles size={18} strokeWidth={2.5} />
            </div>
            <ArrowUpRight size={18} className="text-zinc-300 group-hover:text-violet-600 transition-colors" />
          </div>
          <h3 className="text-zinc-500 text-[13px] sm:text-xs font-semibold uppercase tracking-wider mb-1">Active Services</h3>
          <p className="text-[22px] sm:text-3xl font-bold text-zinc-900 tracking-tight mb-3">{servicesCount}</p>
          {servicesActive ? (
            <div className="flex items-center gap-1.5 text-violet-700 text-[13px] sm:text-xs font-bold bg-violet-50 px-2.5 py-1 rounded-lg w-fit">
              <span>Capabilities Live</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-zinc-500 text-[13px] sm:text-xs font-bold bg-zinc-100 px-2.5 py-1 rounded-lg w-fit">
              <span>Page Hidden</span>
            </div>
          )}
        </Link>

        {/* Metric 3: Projects */}
        <Link 
          href="/admin/projects"
          className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-3xl relative overflow-hidden group hover:bg-white hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-300 block"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100/50 group-hover:scale-105 transition-transform">
              <FileText size={18} strokeWidth={2.5} />
            </div>
            <ArrowUpRight size={18} className="text-zinc-300 group-hover:text-emerald-600 transition-colors" />
          </div>
          <h3 className="text-zinc-500 text-[13px] sm:text-xs font-semibold uppercase tracking-wider mb-1">Projects & News</h3>
          <p className="text-[22px] sm:text-3xl font-bold text-zinc-900 tracking-tight mb-3">{projectsCount}</p>
          {projectsActive ? (
            <div className="flex items-center gap-1.5 text-emerald-700 text-[13px] sm:text-xs font-bold bg-emerald-50 px-2.5 py-1 rounded-lg w-fit">
              <span>Published Projects</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-zinc-500 text-[13px] sm:text-xs font-bold bg-zinc-100 px-2.5 py-1 rounded-lg w-fit">
              <span>Page Hidden</span>
            </div>
          )}
        </Link>

        {/* Metric 4: Managed Pages */}
        <Link 
          href="/admin/pages"
          className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-3xl relative overflow-hidden group hover:bg-white hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-300 block"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100/50 group-hover:scale-105 transition-transform">
              <FolderKanban size={18} strokeWidth={2.5} />
            </div>
            <ArrowUpRight size={18} className="text-zinc-300 group-hover:text-amber-600 transition-colors" />
          </div>
          <h3 className="text-zinc-500 text-[13px] sm:text-xs font-semibold uppercase tracking-wider mb-1">Managed Pages</h3>
          <p className="text-[22px] sm:text-3xl font-bold text-zinc-900 tracking-tight mb-3">{activePagesCount} / {cmsPages.length}</p>
          <div className="flex items-center gap-1.5 text-emerald-700 text-[13px] sm:text-xs font-bold bg-emerald-50 px-2.5 py-1 rounded-lg w-fit">
            <ShieldCheck size={13} strokeWidth={2.5} />
            <span>{Math.round((activePagesCount / cmsPages.length) * 100)}% Operational</span>
          </div>
        </Link>

      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2/3): Real CMS Status Table */}
        <div className="lg:col-span-2 bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-[16px] sm:text-lg font-bold text-zinc-950 tracking-tight">CMS Pages & Real Status</h3>
              <p className="text-[13px] sm:text-xs text-zinc-400 mt-0.5">Real-time status, routes and direct editing shortcuts</p>
            </div>
            <Link 
              href="/admin/pages" 
              className="text-[13px] sm:text-xs font-semibold text-[#267298] hover:text-[#1a4f6a] transition-colors bg-[#267298]/10 px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
            >
              <span>Manage All Pages</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-zinc-400 text-[12px] sm:text-[11px] uppercase tracking-widest border-b border-zinc-100">
                  <th className="pb-3.5 font-bold">Page</th>
                  <th className="pb-3.5 font-bold">Details</th>
                  <th className="pb-3.5 font-bold">Status</th>
                  <th className="pb-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-[15px] sm:text-sm divide-y divide-zinc-100/60">
                {cmsPages.map((page) => {
                  const PageIcon = page.icon
                  return (
                    <tr key={page.id} className="hover:bg-white/60 transition-colors group">
                      <td className="py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-500 font-bold group-hover:bg-[#267298]/10 group-hover:text-[#267298] transition-colors text-[13px] sm:text-xs shrink-0">
                            <PageIcon size={15} />
                          </div>
                          <div>
                            <span className="font-semibold text-zinc-900 block leading-tight">{page.name}</span>
                            <span className="text-[13px] sm:text-xs text-zinc-400 font-mono">{page.path}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 text-[13px] sm:text-xs text-zinc-500 font-medium">
                        {page.detail}
                      </td>
                      <td className="py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] sm:text-[10px] font-bold uppercase tracking-wider ${
                          page.isActive 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                            : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          {page.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={page.path.startsWith('/') ? page.path : `/${page.path}`}
                            target="_blank"
                            className="p-1.5 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-lg transition-all"
                            title="Preview Page"
                          >
                            <Eye size={14} />
                          </Link>
                          <Link
                            href={page.editHref}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[13px] sm:text-xs font-medium text-[#267298] bg-[#267298]/8 hover:bg-[#267298]/15 rounded-lg transition-all"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (1/3): Quick Actions & System Info */}
        <div className="space-y-6">
          
          {/* Quick Actions Card */}
          <div className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-3xl p-6">
            <h3 className="text-[17px] sm:text-base font-bold text-zinc-950 mb-4 tracking-tight">Quick Actions</h3>
            <div className="space-y-2">
              
              <Link 
                href="/admin/portfolio" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70 hover:bg-white hover:border-[#267298]/30 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div>
                  <span className="text-[14px] sm:text-sm font-semibold block leading-tight group-hover:text-[#267298] transition-colors">Manage Portfolio</span>
                  <span className="text-[12px] sm:text-[11px] text-zinc-400">Add or edit showcase items</span>
                </div>
                <ArrowUpRight size={16} className="text-zinc-400 group-hover:text-[#267298] transition-colors shrink-0" />
              </Link>

              <Link 
                href="/admin/services" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70 hover:bg-white hover:border-[#267298]/30 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div>
                  <span className="text-[14px] sm:text-sm font-semibold block leading-tight group-hover:text-[#267298] transition-colors">Edit Services</span>
                  <span className="text-[12px] sm:text-[11px] text-zinc-400">Update capabilities & offerings</span>
                </div>
                <ArrowUpRight size={16} className="text-zinc-400 group-hover:text-[#267298] transition-colors shrink-0" />
              </Link>

              <Link 
                href="/admin/projects" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70 hover:bg-white hover:border-[#267298]/30 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div>
                  <span className="text-[14px] sm:text-sm font-semibold block leading-tight group-hover:text-[#267298] transition-colors">Publish Projects</span>
                  <span className="text-[12px] sm:text-[11px] text-zinc-400">Manage case studies & news</span>
                </div>
                <ArrowUpRight size={16} className="text-zinc-400 group-hover:text-[#267298] transition-colors shrink-0" />
              </Link>

              <Link 
                href="/admin/clients" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70 hover:bg-white hover:border-[#267298]/30 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div>
                  <span className="text-[14px] sm:text-sm font-semibold block leading-tight group-hover:text-[#267298] transition-colors">Client Logos</span>
                  <span className="text-[12px] sm:text-[11px] text-zinc-400">Partner & brand trust list</span>
                </div>
                <ArrowUpRight size={16} className="text-zinc-400 group-hover:text-[#267298] transition-colors shrink-0" />
              </Link>

              <Link 
                href="/admin/team" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70 hover:bg-white hover:border-[#267298]/30 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div>
                  <span className="text-[14px] sm:text-sm font-semibold block leading-tight group-hover:text-[#267298] transition-colors">Team Members</span>
                  <span className="text-[12px] sm:text-[11px] text-zinc-400">Manage staff & leadership</span>
                </div>
                <ArrowUpRight size={16} className="text-zinc-400 group-hover:text-[#267298] transition-colors shrink-0" />
              </Link>

              <Link 
                href="/admin/call-to-action" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70 hover:bg-white hover:border-[#267298]/30 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div>
                  <span className="text-[14px] sm:text-sm font-semibold block leading-tight group-hover:text-[#267298] transition-colors">Call to Action</span>
                  <span className="text-[12px] sm:text-[11px] text-zinc-400">Global site footer banner</span>
                </div>
                <ArrowUpRight size={16} className="text-zinc-400 group-hover:text-[#267298] transition-colors shrink-0" />
              </Link>

              <Link 
                href="/admin/logs" 
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-[#267298]/20 bg-[#267298]/5 hover:bg-[#267298]/10 hover:border-[#267298]/40 hover:shadow-sm transition-all group text-zinc-800"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#267298]/15 text-[#267298] flex items-center justify-center shrink-0">
                    <History size={16} />
                  </div>
                  <div>
                    <span className="text-[14px] sm:text-sm font-semibold block leading-tight text-[#267298]">Activity & Audit Logs</span>
                    <span className="text-[12px] sm:text-[11px] text-zinc-500">Track all database updates & diffs</span>
                  </div>
                </div>
                <ArrowUpRight size={16} className="text-[#267298] transition-colors shrink-0" />
              </Link>

            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
