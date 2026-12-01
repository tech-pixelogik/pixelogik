export default function LogsLoading() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-pulse pb-16">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-32 bg-zinc-200/80 rounded-md" />
        <div className="h-8 w-64 bg-zinc-200 rounded-xl" />
        <div className="h-4 w-96 bg-zinc-200/60 rounded-md" />
      </div>

      {/* Main Card skeleton */}
      <div className="bg-white rounded-2xl border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between pb-6 border-b border-zinc-100">
          <div className="space-y-2">
            <div className="h-3 w-28 bg-zinc-200 rounded" />
            <div className="h-6 w-52 bg-zinc-300 rounded" />
          </div>
          <div className="h-7 w-20 bg-zinc-100 rounded-full" />
        </div>
        <div className="h-10 w-full bg-zinc-50 rounded-xl border border-zinc-100" />
        <div className="rounded-xl border border-zinc-100 overflow-hidden divide-y divide-zinc-100">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-16 bg-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-6 w-20 bg-zinc-100 rounded-lg" />
                <div className="h-6 w-24 bg-zinc-100 rounded-lg" />
                <div className="h-4 w-64 bg-zinc-200 rounded" />
              </div>
              <div className="h-4 w-28 bg-zinc-100 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
