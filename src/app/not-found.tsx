
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#0d0d0d] text-white px-4">
      <h1 className="text-6xl font-bold text-[#267298] mb-4">404</h1>
      <h2 className="text-2xl font-semibold mb-4">Page Not Found</h2>
      <p className="text-zinc-400 mb-8 max-w-md text-center">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="px-6 py-3 bg-[#267298] hover:bg-[#1f5d7d] text-white rounded-xl font-medium transition-all shadow-lg"
      >
        Return Home
      </Link>
    </div>
  );
}
