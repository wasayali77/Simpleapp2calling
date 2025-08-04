// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      // First handle main app2 routes (more specific)
      {
        source: '/app2',
        destination: '/api/proxy/app2',
      },
      // Then handle _next static files
      {
        source: '/app2/_next/:path*',
        destination: '/api/proxy/app2/_next/:path*',
      },
      // Finally handle all other app2 routes
      {
        source: '/app2/:path*',
        destination: '/api/proxy/app2/:path*',
      },
    ]
  },
}

module.exports = nextConfig