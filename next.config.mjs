/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
    // Public pages are cached on the server for 60s (export const revalidate)
    // and cleared on every admin save. Keep the client router cache short so
    // in-app navigation doesn't show a page older than that.
    staleTimes: {
      dynamic: 0,
      static: 30,
    },
  },
  // Allow a second local preview to keep its generated routes separate.
  distDir: process.env.PIXELOGIK_DIST_DIR || '.next',
  async rewrites() {
    return [
      {
        source: '/favicon.ico',
        destination: '/images/icon.webp',
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/stories',
        destination: '/projects',
        permanent: true,
      },
      {
        source: '/stories/:slug',
        destination: '/projects/:slug',
        permanent: true,
      },
      {
        source: '/career',
        destination: '/careers',
        permanent: true,
      },
      {
        source: '/admin/stories',
        destination: '/admin/projects',
        permanent: true,
      },
      {
        source: '/admin/stories/:slug',
        destination: '/admin/projects/:slug',
        permanent: true,
      },
      {
        source: '/admin/pages/stories',
        destination: '/admin/pages/projects',
        permanent: true,
      },
      {
        source: '/admin/pages/call-to-action',
        destination: '/admin/call-to-action',
        permanent: true,
      },
      {
        source: '/admin/pages/clients',
        destination: '/admin/clients',
        permanent: true,
      },
      {
        source: '/admin/pages/team',
        destination: '/admin/team',
        permanent: true,
      },
      {
        source: '/admin/login',
        destination: '/login',
        permanent: false,
      },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'fastly.picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'pixelogik.ae',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.vimeocdn.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.vimeocdn.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.firebasestorage.app',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'vumbnail.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
