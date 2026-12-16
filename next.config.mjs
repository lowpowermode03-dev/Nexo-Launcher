/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ["*.e2b.app"],
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
