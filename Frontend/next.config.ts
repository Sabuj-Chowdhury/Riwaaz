import type { NextConfig } from "next";
import { realpathSync } from "node:fs";
import path from "node:path";
import bundleAnalyzer from "@next/bundle-analyzer";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

/**
 * Git worktrees share the primary checkout's `node_modules` through a symlink.
 * Turbopack does not follow links outside its root, so the shared checkout is
 * registered as an additional root when dependencies resolve elsewhere. In a
 * normal checkout (and in CI/Vercel) this is a no-op.
 */
function sharedCheckoutRoot(): string | undefined {
  const projectRoot = process.cwd();

  try {
    const nodeModules = realpathSync(path.join(projectRoot, "node_modules"));
    const resolved = path.dirname(nodeModules);
    const insideProject =
      resolved === projectRoot ||
      resolved.startsWith(`${projectRoot}${path.sep}`);

    return insideProject ? undefined : resolved;
  } catch {
    return undefined;
  }
}

const sharedRoot = sharedCheckoutRoot();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Allows a production build beside a running `next dev` without fighting
  // over `.next`. Defaults to the standard directory.
  distDir: process.env.RIWAAZ_DIST_DIR ?? ".next",
  images: {
    // Phase 2 admin uploads and seeded products are served by Cloudinary.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
    // Phase 3 image audit: prefer AVIF, fall back to WebP. Both are produced by
    // the built-in optimizer for Cloudinary sources as well.
    formats: ["image/avif", "image/webp"],
    // Cloudinary uploads are immutable per URL (replacing an image mints a new
    // public id), so optimized variants can be cached aggressively.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    // Keep the defaults but add the 1440 breakpoint used by the desktop layout
    // and 192px for 2x admin/cart thumbnails. Both avoid oversized variants.
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    imageSizes: [32, 48, 64, 96, 128, 192, 256, 384],
  },
  experimental: {
    // lucide-react and react-icons/* are optimized by default; radix-ui is a
    // barrel over every primitive used by the shared UI layer.
    optimizePackageImports: ["radix-ui"],
    ...(sharedRoot
      ? {
          turbopackAdditionalRoots: {
            sharedCheckout: {
              path: sharedRoot,
              ignoreIfMissing: true,
            },
          },
        }
      : {}),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withBundleAnalyzer(nextConfig);
