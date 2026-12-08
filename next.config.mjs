/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ensure public/ assets (logos, backgrounds, signatures, fonts) read via fs
  // in API routes are always bundled into Vercel serverless functions.
  outputFileTracingIncludes: {
    '/api/**': ['./public/**/*'],
  },
};

export default nextConfig;
