import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

/**
 * Cache-Control for the public read API.
 *
 * Public catalogue reads (products, collections, homepage, settings and
 * product-scoped reviews) are safe to cache for a short window because their
 * data only changes when an admin mutates it. Everything else — auth, admin
 * reads, dashboard, mutations, errors — is explicitly `no-store` so tokens and
 * private data are never cached by a browser, proxy or CDN.
 *
 * Disable the public headers with `PUBLIC_CACHE_ENABLED=false`.
 */
const NO_STORE = "no-store";

const PUBLIC_CACHE_VALUE = [
  "public",
  `max-age=${env.PUBLIC_CACHE_MAX_AGE}`,
  `stale-while-revalidate=${env.PUBLIC_CACHE_STALE_WHILE_REVALIDATE}`,
].join(", ");

// Paths are relative to the `/api/v1` mount. The negative lookahead keeps the
// admin reads (`/products/admin`, `/collections/admin`) out of the public set.
const PUBLIC_PATHS: readonly RegExp[] = [
  /^\/products$/,
  /^\/products\/(?!admin(?:\/|$))[^/]+$/,
  /^\/products\/(?!admin(?:\/|$))[^/]+\/reviews$/,
  /^\/collections$/,
  /^\/collections\/(?!admin(?:\/|$))[^/]+$/,
  /^\/homepage$/,
  /^\/settings$/,
];

const normalizePath = (path: string): string => {
  if (path.length > 1 && path.endsWith("/")) {
    return path.replace(/\/+$/, "");
  }
  return path;
};

const isPublicRead = (req: Request): boolean => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return false;
  }

  const path = normalizePath(req.path);
  return PUBLIC_PATHS.some((pattern) => pattern.test(path));
};

export const cacheControl = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (!env.PUBLIC_CACHE_ENABLED || !isPublicRead(req)) {
    res.setHeader("Cache-Control", NO_STORE);
    next();
    return;
  }

  // The public header is only attached to successful reads. A 404 for an
  // unknown slug (and any thrown error) falls back to `no-store` so failures
  // are never cached.
  const sendJson = res.json.bind(res);
  res.json = (body?: unknown) => {
    res.setHeader(
      "Cache-Control",
      res.statusCode === 200 ? PUBLIC_CACHE_VALUE : NO_STORE,
    );
    return sendJson(body);
  };

  next();
};
