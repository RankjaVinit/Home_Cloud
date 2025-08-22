/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow development origins for CORS
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization, Range' },
        ],
      },
    ];
  },
  // Image domains for external images (if needed)
  images: {
    domains: [],
  },
};

export default nextConfig;
