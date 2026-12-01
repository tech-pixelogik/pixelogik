"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import AdminSidebarNav from "./AdminSidebarNav";

const STORAGE_KEY = "admin-sidebar-collapsed";

export default function AdminSidebar({ logoutAction }: { logoutAction: () => void | Promise<void> }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") setCollapsed(true);
    } catch {}
  }, []);

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  return (
    <div className="hidden md:flex flex-col p-4 shrink-0 sticky top-0 h-screen">
      <aside
        className={`relative h-[calc(100vh-32px)] bg-white/70 backdrop-blur-2xl border border-white/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-3xl flex flex-col transition-[width] duration-300 ease-in-out ${
          collapsed ? "w-[84px]" : "w-[260px]"
        }`}
      >
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-8 -right-3 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-sm hover:text-[#267298] hover:border-[#267298]/40 transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>

        <div className="flex flex-col flex-1 overflow-hidden rounded-3xl">
          <div className={`h-24 flex items-center z-10 pt-4 ${collapsed ? "justify-center px-0" : "px-8"}`}>
            <Link href="/" className={`h-10 block overflow-hidden ${collapsed ? "w-[42px]" : "w-32"}`}>
              {/* Full-size logo is clipped to its left mark when collapsed */}
              <span className="relative block w-32 h-10">
                <Image
                  src="/images/logo.png"
                  alt="Pixelogik Logo"
                  fill
                  className="object-contain object-left brightness-0"
                  priority
                />
              </span>
            </Link>
          </div>

          <AdminSidebarNav collapsed={collapsed} />

          <div className="p-4 z-10 mt-auto">
            <form action={logoutAction}>
              <button
                type="submit"
                title="Log Out"
                className={`flex items-center gap-3 py-3 w-full rounded-xl text-zinc-500 hover:bg-zinc-100/80 hover:text-zinc-900 transition-all text-left text-[15px] sm:text-sm font-medium cursor-pointer ${
                  collapsed ? "justify-center px-0" : "px-4"
                }`}
              >
                <LogOut size={18} className="shrink-0" />
                {!collapsed && "Log Out"}
              </button>
            </form>
          </div>
        </div>
      </aside>
    </div>
  );
}
