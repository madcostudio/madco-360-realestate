/** @type {import('next').NextStyle} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const nextConfig = {
  // Configured to support both subdomain (estates.madco.in) and fallback subpath (madco.in/estates)
  basePath: basePath,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'uskckrvlpczppnguylcq.supabase.co',
      },
    ],
  },
  // Ensure trailing slashes match SEO preferences
  trailingSlash: false,
  async redirects() {
    // the old sample listings are gone; send their links to the front page
    return ['/search', '/property/:path*', '/owner/:path*', '/dashboard', '/homes-in-:city'].map((source) => ({ source, destination: '/', permanent: false }));
  },
};

export default nextConfig;
