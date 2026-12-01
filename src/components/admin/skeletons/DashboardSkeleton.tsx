import React from "react";
import { SkeletonPulse } from "./AdminSkeletonPulse";

export default function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto space-y-10 font-dm-sans animate-in fade-in duration-200 relative pb-12">
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6">
        <div>
          <SkeletonPulse className="w-36 h-9 rounded-xl" />
          <SkeletonPulse className="w-80 max-w-full h-4 mt-2.5 rounded-md" />
        </div>

        <div className="flex items-center gap-3">
          <SkeletonPulse className="w-36 h-10 rounded-xl" />
          <SkeletonPulse className="w-40 h-10 rounded-xl bg-[#267298]/20" />
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-3xl relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <SkeletonPulse className="w-10 h-10 rounded-2xl bg-zinc-100" />
              <SkeletonPulse className="w-4 h-4 rounded" />
            </div>
            <SkeletonPulse className="w-24 h-3.5 rounded-md mb-2" />
            <SkeletonPulse className="w-16 h-8 rounded-lg mb-3" />
            <SkeletonPulse className="w-28 h-6 rounded-lg bg-zinc-100" />
          </div>
        ))}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): CMS Status Table */}
        <div className="lg:col-span-2 bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <SkeletonPulse className="w-48 h-6 rounded-lg" />
              <SkeletonPulse className="w-64 h-3.5 mt-1.5 rounded-md" />
            </div>
            <SkeletonPulse className="w-32 h-8 rounded-lg" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="pb-3.5">
                    <SkeletonPulse className="w-16 h-3 rounded" />
                  </th>
                  <th className="pb-3.5">
                    <SkeletonPulse className="w-16 h-3 rounded" />
                  </th>
                  <th className="pb-3.5">
                    <SkeletonPulse className="w-16 h-3 rounded" />
                  </th>
                  <th className="pb-3.5 text-right">
                    <SkeletonPulse className="w-16 h-3 rounded ml-auto" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100/60">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
                  <tr key={row}>
                    <td className="py-3.5">
                      <div className="flex items-center gap-3">
                        <SkeletonPulse className="w-8 h-8 rounded-xl shrink-0" />
                        <div>
                          <SkeletonPulse className="w-28 h-4 rounded-md mb-1" />
                          <SkeletonPulse className="w-20 h-3 rounded-md" />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5">
                      <SkeletonPulse className="w-40 h-3.5 rounded-md" />
                    </td>
                    <td className="py-3.5">
                      <SkeletonPulse className="w-16 h-5 rounded-full" />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <SkeletonPulse className="w-7 h-7 rounded-lg" />
                        <SkeletonPulse className="w-14 h-7 rounded-lg bg-[#267298]/15" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (1/3): Quick Actions */}
        <div className="space-y-6">
          <div className="bg-white/60 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-3xl p-6">
            <SkeletonPulse className="w-32 h-5 rounded-md mb-4" />
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5, 6].map((action) => (
                <div
                  key={action}
                  className="w-full flex items-center justify-between p-3 rounded-2xl border border-zinc-100/80 bg-white/70"
                >
                  <div>
                    <SkeletonPulse className="w-32 h-4 rounded-md mb-1" />
                    <SkeletonPulse className="w-44 h-3 rounded-md" />
                  </div>
                  <SkeletonPulse className="w-4 h-4 rounded shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
