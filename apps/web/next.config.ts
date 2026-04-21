import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@isc/schema", "@isc/env", "@isc/sdk-ts"],
  /* config options here */
};

export default nextConfig;
