// next.config.js - Complete solution with API routes
/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      // Proxy API calls from app2
      {
        source: '/api/services',
        destination: '/api/proxy/app2/api/services',
      },
      {
        source: '/api/:path*',
        destination: '/api/proxy/app2/api/:path*',
      },
      // Main app2 routes
      {
        source: '/app2',
        destination: '/api/proxy/app2',
      },
      {
        source: '/app2/:path*',
        destination: '/api/proxy/app2/:path*',
      },
    ]
  },
}

module.exports = nextConfig