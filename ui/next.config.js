/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  env: {
    WP_GRAPHQL_URL: process.env.WP_GRAPHQL_URL || "https://example.com/graphql",
    WP_WEBHOOK_SECRET: process.env.WP_WEBHOOK_SECRET || "replace-me",
  },
};

module.exports = nextConfig;
