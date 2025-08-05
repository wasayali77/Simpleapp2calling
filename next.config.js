// next.config.js - Clean solution
/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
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