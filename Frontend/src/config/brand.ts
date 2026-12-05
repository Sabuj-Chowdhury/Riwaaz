/**
 * first-visit  → full-screen RIWAAZ loader only on the first Home visit per session
 * always       → every Home visit
 * never        → skeletons only
 */
export const homeLoaderMode: "first-visit" | "always" | "never" = "first-visit";

export const homeLoader = {
  minDurationMs: 300,
  maxDurationMs: 1200,
  sessionKey: "riwaaz-home-loaded",
} as const;
