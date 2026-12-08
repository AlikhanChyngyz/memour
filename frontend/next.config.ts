import type { NextConfig } from "next";

// Where the FastAPI backend runs. The browser never calls it directly: requests
// to /api/* go through Next, so the session cookie stays on one origin.
const API_URL = process.env.API_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
