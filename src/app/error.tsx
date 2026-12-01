'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App Router Caught Error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-5">
          <AlertCircle size={24} />
        </div>
        
        <h2 className="text-[18px] sm:text-xl font-bold text-white mb-2">Something went wrong</h2>
        <p className="text-[15px] sm:text-sm text-zinc-400 mb-6 leading-relaxed">
          {error?.message && error.message !== 'Connection closed.'
            ? error.message
            : 'A temporary connection issue occurred while communicating with the server. Please try refreshing or returning to the homepage.'}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#267298] hover:bg-[#1E5A78] text-white text-[15px] sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <RefreshCw size={15} />
            <span>Try Again</span>
          </button>
          
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[15px] sm:text-sm font-semibold transition-colors border border-zinc-700"
          >
            <Home size={15} />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
