'use client';

import React, { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global Application Error:', error);
  }, [error]);

  const isConnectionError =
    error?.message?.toLowerCase().includes('connection') ||
    error?.message?.toLowerCase().includes('network') ||
    error?.message === 'Connection closed.';

  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6 font-sans antialiased m-0">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-5 text-xl font-bold">
            !
          </div>

          <h2 className="text-xl font-bold text-white mb-2">
            {isConnectionError ? 'Connection Interrupted' : 'Something went wrong'}
          </h2>
          <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
            {isConnectionError
              ? 'The network connection was closed unexpectedly or interrupted. Please reload the page to restore your session.'
              : error?.message || 'An unexpected client error occurred.'}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => reset()}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#267298] hover:bg-[#1E5A78] text-white text-sm font-semibold transition-colors cursor-pointer border-0"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-semibold transition-colors border border-zinc-700 cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
