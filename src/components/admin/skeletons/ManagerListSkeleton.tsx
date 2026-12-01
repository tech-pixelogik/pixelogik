import React from "react";
import { SkeletonPulse } from "./AdminSkeletonPulse";

export default function ManagerListSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-200 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <SkeletonPulse className="w-36 h-3.5 rounded-md mb-2" />
          <SkeletonPulse className="w-56 h-8 rounded-xl" />
          <SkeletonPulse className="w-full max-w-xl h-4 mt-2 rounded-md" />
        </div>
      </div>

      {/* Sticky Dual Toolbar Placeholder */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl overflow-hidden">
        {/* Row 1: Context & Counts */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white">
          <div className="flex items-center gap-2">
            <SkeletonPulse className="w-2 h-2 rounded-full bg-[#267298]/40" />
            <SkeletonPulse className="w-48 h-3.5 rounded-md" />
          </div>
          <SkeletonPulse className="w-24 h-4 rounded-md" />
        </div>

        {/* Row 2: Category Filter Buttons & Action */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((cat) => (
              <SkeletonPulse key={cat} className="w-20 h-8 rounded-xl" />
            ))}
          </div>
          <SkeletonPulse className="w-36 h-9 rounded-xl bg-[#267298]/20" />
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-100">
          <div>
            <SkeletonPulse className="w-32 h-3.5 rounded-md mb-1.5" />
            <SkeletonPulse className="w-52 h-6 rounded-lg" />
            <SkeletonPulse className="w-80 max-w-full h-3.5 mt-1.5 rounded-md" />
          </div>
          <SkeletonPulse className="w-44 h-9 rounded-xl" />
        </div>

        {/* Search & Filter Bar */}
        <div className="pt-1">
          <SkeletonPulse className="w-full max-w-md h-10 rounded-xl" />
        </div>

        {/* Items List */}
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="flex items-center justify-between p-4 rounded-xl border border-zinc-100/90 bg-zinc-50/40"
            >
              <div className="flex items-center gap-4">
                <SkeletonPulse className="w-12 h-12 rounded-xl shrink-0" />
                <div className="space-y-1.5">
                  <SkeletonPulse className="w-44 h-4 rounded-md" />
                  <div className="flex items-center gap-2">
                    <SkeletonPulse className="w-24 h-3 rounded-md" />
                    <SkeletonPulse className="w-16 h-4 rounded-full bg-zinc-200/50" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <SkeletonPulse className="w-8 h-8 rounded-lg" />
                <SkeletonPulse className="w-8 h-8 rounded-lg" />
                <SkeletonPulse className="w-8 h-8 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        {/* Pagination Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
          <SkeletonPulse className="w-28 h-4 rounded-md" />
          <div className="flex items-center gap-2">
            <SkeletonPulse className="w-20 h-8 rounded-lg" />
            <SkeletonPulse className="w-20 h-8 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
