"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FolderKanban, FileText, Building2, Layers, Sparkles, Users, Megaphone, ClipboardList, Images, History } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";

export default function AdminSidebarNav({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  
  // Eagerly track the clicked path for instant visual feedback
  const [activePath, setActivePath] = useState(pathname);

  // Sync back if pathname changes (e.g. via browser back button)
  useEffect(() => {
    setActivePath(pathname);
  }, [pathname]);

  const links = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/pages", label: "Pages", icon: FolderKanban },
    { href: "/admin/forms", label: "Forms", icon: ClipboardList },
    { href: "/admin/call-to-action", label: "Call to Action", icon: Megaphone },
    { href: "/admin/services", label: "Services", icon: Sparkles },
    { href: "/admin/portfolio", label: "Portfolio", icon: Layers },
    { href: "/admin/specialty-images", label: "Specialty Images", icon: Images },
    { href: "/admin/projects", label: "Projects", icon: FileText },
    { href: "/admin/clients", label: "Clients", icon: Building2 },
    { href: "/admin/team", label: "Team", icon: Users },
    { href: "/admin/logs", label: "Activity Logs", icon: History },
  ];

  return (
    <nav className="flex-1 px-4 py-3 space-y-[11px] z-10 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {links.map((link) => {
        const Icon = link.icon;
        // Check if the eagerly tracked path matches the link
        const isActive = 
          activePath === link.href || 
          (link.href !== "/admin" && activePath?.startsWith(link.href) && link.href !== "#");

        return (
          <Link
            key={link.label}
            href={link.href}
            onClick={() => setActivePath(link.href)}
            title={collapsed ? link.label : undefined}
            className={`relative flex items-center gap-3 py-2 rounded-2xl transition-all duration-300 ${
              collapsed ? "justify-center px-0" : "px-4"
            } ${
              isActive
                ? "text-[#267298] font-semibold" 
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="activeNavBg"
                className="absolute inset-0 bg-[#267298]/8 border border-[#267298]/15 rounded-2xl"
                initial={false}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <div className="relative z-10 flex items-center gap-3">
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} className="shrink-0" />
              {!collapsed && <span className="text-[15px] sm:text-sm whitespace-nowrap">{link.label}</span>}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
