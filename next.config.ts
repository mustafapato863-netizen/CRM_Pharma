import type { NextConfig } from "next";
import withBundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Keep browser-test artifacts isolated when a local dev server owns `.next`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

const withAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(withAnalyzer(nextConfig));
