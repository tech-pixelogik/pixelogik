import React from "react";
import { SkeletonPulse } from "./AdminSkeletonPulse";

export default function EditorPageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-200 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <SkeletonPulse className="w-28 h-4 rounded-md mb-2.5" />
          <SkeletonPulse className="w-64 h-8 rounded-xl" />
          <SkeletonPulse className="w-full max-w-lg h-4 mt-2 rounded-md" />
        </div>
      </div>

      {/* Sticky Floating Toolbar */}
      <div className="sticky top-3 z-40 bg-white border border-zinc-200 shadow-sm rounded-2xl overflow-hidden">
        {/* Row 1: Active Field & Status */}
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-zinc-100 bg-white">
          <div className="flex items-center gap-2">
            <SkeletonPulse className="w-2 h-2 rounded-full bg-[#267298]/40" />
            <SkeletonPulse className="w-20 h-3 rounded" />
            <SkeletonPulse className="w-24 h-3.5 rounded" />
            <SkeletonPulse className="w-32 h-3.5 rounded bg-[#267298]/15" />
          </div>
          <SkeletonPulse className="w-28 h-4 rounded-md" />
        </div>

        {/* Row 2: Formatting Tools + Save Button */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white">
          <div className="flex items-center gap-2 overflow-x-auto">
            {/* Undo/Redo */}
            <div className="flex items-center gap-1 pr-2 border-r border-zinc-100">
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
            </div>

            {/* Headings */}
            <div className="flex items-center gap-1 pr-2 border-r border-zinc-100">
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
            </div>

            {/* Basic Formatting */}
            <div className="flex items-center gap-1 pr-2 border-r border-zinc-100">
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
            </div>

            {/* Color & Links */}
            <div className="flex items-center gap-1">
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
              <SkeletonPulse className="w-7 h-7 rounded-lg" />
            </div>
          </div>

          <SkeletonPulse className="w-36 h-9 rounded-xl bg-[#267298]/20 shrink-0" />
        </div>
      </div>

      {/* Section Card 1: Primary Section */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        <div className="pb-3 border-b border-zinc-100">
          <SkeletonPulse className="w-28 h-3.5 rounded-md mb-1.5" />
          <SkeletonPulse className="w-48 h-6 rounded-lg" />
          <SkeletonPulse className="w-96 max-w-full h-3.5 mt-1.5 rounded-md" />
        </div>

        {/* Input Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <SkeletonPulse className="w-24 h-4 rounded-md" />
            <SkeletonPulse className="w-full h-11 rounded-xl" />
            <SkeletonPulse className="w-40 h-3 rounded" />
          </div>
          <div className="space-y-2">
            <SkeletonPulse className="w-32 h-4 rounded-md" />
            <SkeletonPulse className="w-full h-11 rounded-xl" />
            <SkeletonPulse className="w-48 h-3 rounded" />
          </div>
        </div>

        {/* Media / Video Upload Area */}
        <div className="space-y-2 pt-2">
          <SkeletonPulse className="w-36 h-4 rounded-md" />
          <div className="w-full h-32 rounded-2xl border-2 border-dashed border-zinc-200/90 bg-zinc-50/50 flex flex-col items-center justify-center gap-2.5">
            <SkeletonPulse className="w-10 h-10 rounded-2xl bg-zinc-200" />
            <SkeletonPulse className="w-48 h-3.5 rounded-md" />
            <SkeletonPulse className="w-32 h-3 rounded-md" />
          </div>
        </div>
      </div>

      {/* Section Card 2: Narrative & Additional Content */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        <div className="pb-3 border-b border-zinc-100">
          <SkeletonPulse className="w-32 h-3.5 rounded-md mb-1.5" />
          <SkeletonPulse className="w-52 h-6 rounded-lg" />
          <SkeletonPulse className="w-80 max-w-full h-3.5 mt-1.5 rounded-md" />
        </div>

        {/* Rich Text Editor Box Placeholder */}
        <div className="space-y-2">
          <SkeletonPulse className="w-28 h-4 rounded-md" />
          <div className="w-full h-28 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-2.5">
            <SkeletonPulse className="w-full h-3.5 rounded" />
            <SkeletonPulse className="w-5/6 h-3.5 rounded" />
            <SkeletonPulse className="w-2/3 h-3.5 rounded" />
          </div>
        </div>

        {/* Secondary Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div className="space-y-2">
            <SkeletonPulse className="w-24 h-4 rounded-md" />
            <SkeletonPulse className="w-full h-11 rounded-xl" />
          </div>
          <div className="space-y-2">
            <SkeletonPulse className="w-28 h-4 rounded-md" />
            <SkeletonPulse className="w-full h-11 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
