import React from "react";

export function SkeletonPulse({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-zinc-200/70 rounded-lg animate-pulse ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
    </div>
  );
}
