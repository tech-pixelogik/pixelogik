'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';

export default function ProjectDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Project Detail Admin Error:', error);
  }, [error]);

  return (
    <div className="max-w-2xl mx-auto my-12 bg-white border border-zinc-200 rounded-2xl p-8 text-center shadow-xs">
      <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center mx-auto mb-4">
        <AlertCircle size={24} />
      </div>
      
      <h2 className="text-[18px] sm:text-xl font-bold text-zinc-900 mb-2">Unable to Load Project Editor</h2>
      <p className="text-[15px] sm:text-sm text-zinc-600 mb-6 max-w-md mx-auto leading-relaxed">
        {error?.message && error.message !== 'Connection closed.'
          ? error.message
          : 'A connection error occurred while retrieving this project. You can retry loading or head back to the projects list.'}
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={() => reset()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#267298] hover:bg-[#1E5A78] text-white text-[15px] sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
        >
          <RefreshCw size={15} />
          <span>Retry</span>
        </button>
        
        <Link
          href="/admin/projects"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[15px] sm:text-sm font-semibold transition-colors border border-zinc-200"
        >
          <ArrowLeft size={15} />
          <span>Back to Projects List</span>
        </Link>
      </div>
    </div>
  );
}
