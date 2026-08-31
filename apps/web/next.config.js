/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@repo/agents", "@repo/database"],
};

module.exports = nextConfig;