"use client";

import Link from 'next/link';
import { Pencil, Eye, FileText, Link as LinkIcon, Sparkles, Layers, Building2, Users, Briefcase, Mail, Megaphone, ShieldCheck, ScrollText } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getPagesStatus, togglePageStatus } from './actions';

export default function PagesTable() {
  const initialPages = [
    { id: 'homepage', name: 'Homepage', path: '/', editHref: '/admin/pages/homepage', status: true, icon: FileText },
    { id: 'about', name: 'About Us', path: '/about', editHref: '/admin/pages/about', status: true, icon: Users },
    { id: 'services', name: 'Services', path: '/services', editHref: '/admin/pages/services', status: true, icon: Sparkles },
    { id: 'portfolio', name: 'Portfolio', path: '/portfolio', editHref: '/admin/pages/portfolio', status: true, icon: Layers },
    { id: 'projects', name: 'Projects', path: '/projects', editHref: '/admin/pages/projects', status: true, icon: FileText },
    { id: 'careers', name: 'Careers', path: '/careers', editHref: '/admin/pages/careers', status: true, icon: Briefcase },
    { id: 'contact', name: 'Contact', path: '/contact', editHref: '/admin/pages/contact', status: true, icon: Mail },
    { id: 'privacy', name: 'Privacy Policy', path: '/privacy', editHref: '/admin/pages/privacy', status: true, icon: ShieldCheck },
    { id: 'terms', name: 'Terms & Conditions', path: '/terms', editHref: '/admin/pages/terms', status: true, icon: ScrollText },
  ];

  const [pages, setPages] = useState(initialPages);

  useEffect(() => {
    async function loadStatus() {
      const data = await getPagesStatus();
      setPages(prev => prev.map(p => {
        const pageData = data[p.id as keyof typeof data];
        if (pageData) {
          return { ...p, status: pageData.status };
        }
        return p;
      }));
    }
    loadStatus();
  }, []);

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    setPages(pages.map(page =>
      page.id === id ? { ...page, status: !page.status } : page
    ));
    await togglePageStatus(id, currentStatus);
  };

  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-300">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">Content Management</p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">Pages</h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">Manage your website's active pages and their content.</p>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50/50 border-b border-zinc-200/80">
              <th className="py-4 px-6 text-[11px] sm:text-[10px] font-semibold uppercase tracking-widest text-zinc-500 w-1/2">Page Details</th>
              <th className="py-4 px-6 text-[11px] sm:text-[10px] font-semibold uppercase tracking-widest text-zinc-500">Visibility</th>
              <th className="py-4 px-6 text-[11px] sm:text-[10px] font-semibold uppercase tracking-widest text-zinc-500 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {pages.map((page) => {
              const Icon = page.icon;
              return (
                <tr key={page.id} className="hover:bg-zinc-50/50 transition-colors group">
                  
                  {/* Page Name */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-zinc-200/60 flex items-center justify-center shrink-0 group-hover:bg-[#267298]/10 group-hover:text-[#267298] transition-all">
                        <Icon size={18} className="text-zinc-400 group-hover:text-[#267298] transition-colors" strokeWidth={1.5} />
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-900 text-[15px] sm:text-sm mb-0.5">{page.name}</div>
                        <div className="flex items-center gap-1 text-[13px] sm:text-xs text-zinc-400">
                          <LinkIcon size={10} />
                          <span className="font-mono">{page.path}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Toggle Status */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleStatus(page.id, page.status)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#267298]/20 focus:ring-offset-1 cursor-pointer ${
                          page.status ? 'bg-[#267298]' : 'bg-zinc-200'
                        }`}
                        title={page.status ? 'Click to deactivate' : 'Click to activate'}
                      >
                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                          page.status ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`} />
                      </button>
                      <span className={`text-[11px] sm:text-[10px] font-bold tracking-wider uppercase ${page.status ? 'text-[#267298]' : 'text-zinc-400'}`}>
                        {page.status ? 'Active' : 'Hidden'}
                      </span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={page.path.startsWith('/') ? page.path : `/${page.path}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] sm:text-xs font-medium text-zinc-600 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 hover:text-zinc-900 transition-all shadow-sm"
                      >
                        <Eye size={13} />
                        <span className="hidden sm:inline">Preview</span>
                      </Link>
                      <Link
                        href={page.editHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] sm:text-xs font-medium text-[#267298] bg-[#267298]/5 border border-[#267298]/20 rounded-lg hover:bg-[#267298]/10 transition-all shadow-sm"
                      >
                        <Pencil size={13} />
                        <span className="hidden sm:inline">Edit</span>
                      </Link>
                    </div>
                  </td>

                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  );
}
