import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  experimental: {
    agentFeedback: true,
    ...(process.env.NODE_ENV === "development" && {
      serverActions: {
        allowedOrigins: [
          "localhost:3000",
          "9mbzq85r-3000.asse.devtunnels.ms",
        ],
      },
    }),
  },

  turbopack: {
    rules: {
      "*.css": {
        condition: {
          path: /^app\//,
        },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;