import React from "react";
import { SkeletonPulse } from "./AdminSkeletonPulse";

export default function TableSkeleton() {
  return (
    <div className="space-y-8 pb-16 animate-in fade-in duration-200 font-dm-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <SkeletonPulse className="w-36 h-3.5 rounded-md mb-2" />
          <SkeletonPulse className="w-32 h-8 rounded-xl" />
          <SkeletonPulse className="w-80 max-w-full h-4 mt-2 rounded-md" />
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-zinc-200/80 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50/50 border-b border-zinc-200/80">
              <th className="py-4 px-6 w-1/2">
                <SkeletonPulse className="w-24 h-3.5 rounded" />
              </th>
              <th className="py-4 px-6">
                <SkeletonPulse className="w-20 h-3.5 rounded" />
              </th>
              <th className="py-4 px-6 text-right">
                <SkeletonPulse className="w-16 h-3.5 rounded ml-auto" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {[1, 2, 3, 4, 5, 6, 7].map((row) => (
              <tr key={row}>
                {/* Page Details */}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-4">
                    <SkeletonPulse className="w-10 h-10 rounded-xl shrink-0" />
                    <div>
                      <SkeletonPulse className="w-32 h-4 rounded-md mb-1.5" />
                      <SkeletonPulse className="w-20 h-3 rounded-md" />
                    </div>
                  </div>
                </td>

                {/* Toggle Status */}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <SkeletonPulse className="w-9 h-5 rounded-full" />
                    <SkeletonPulse className="w-12 h-3 rounded" />
                  </div>
                </td>

                {/* Actions */}
                <td className="py-4 px-6 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <SkeletonPulse className="w-20 h-8 rounded-lg" />
                    <SkeletonPulse className="w-16 h-8 rounded-lg bg-[#267298]/15" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
