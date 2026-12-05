/**
 * Cloudinary delivery transforms.
 *
 * Uploaded and seeded images are stored by the backend as plain
 * `res.cloudinary.com/<cloud>/image/upload/v123/...` URLs. Serving that URL
 * unchanged ships the original upload (often several MB) for every card and
 * thumbnail. This helper injects an on-the-fly transformation into the upload
 * path so Cloudinary delivers a right-sized, auto-format (AVIF/WebP) asset:
 *
 *   https://res.cloudinary.com/<cloud>/image/upload/v123/riwaaz/a.jpg
 *   -> .../image/upload/f_auto,q_auto,w_800,c_limit/v123/riwaaz/a.jpg
 *
 * Local (`/images/...`) and relative URLs are returned untouched so callers can
 * pass any image source. `next/image` still owns the final `srcset`, so `width`
 * should be the largest rendered pixel width (CSS width x 2 for retina) rather
 * than a value smaller than the slot Next.js may request.
 */

const CLOUDINARY_HOSTNAME = "res.cloudinary.com";
const UPLOAD_MARKER = "/image/upload/";

/** Cloudinary transformation parameter keys we understand when merging. */
const TRANSFORM_KEYS = new Set([
  "a",
  "ac",
  "af",
  "ar",
  "b",
  "bo",
  "c",
  "co",
  "cs",
  "d",
  "dl",
  "dn",
  "dpr",
  "du",
  "e",
  "f",
  "fl",
  "g",
  "h",
  "if",
  "ki",
  "l",
  "o",
  "p",
  "pg",
  "q",
  "r",
  "so",
  "t",
  "u",
  "vc",
  "w",
  "x",
  "y",
  "z",
]);

export type CloudinaryCrop = "fill" | "fit" | "limit" | "scale";

export interface CloudinaryImageOptions {
  /** Target height in pixels. Implies `c_fill` unless `crop` is set. */
  height?: number;
  /** Crop mode. Defaults to `limit` so images are never upscaled. */
  crop?: CloudinaryCrop;
  /** Gravity for `c_fill`, e.g. `north` to match `object-top` cropping. */
  gravity?: "auto" | "north" | "center" | "south" | "face";
  /** Compression level. Defaults to Cloudinary `q_auto`. */
  quality?: number | "auto";
  /** Delivery format. Defaults to `f_auto` (AVIF/WebP where supported). */
  format?: "auto" | "avif" | "webp" | "jpg" | "png";
}

function isTransformSegment(segment: string, hasMoreSegments: boolean) {
  // A version segment (`v1712345678`) is never a transformation.
  if (/^v\d+$/.test(segment)) return false;

  const parts = segment.split(",");
  if (parts.length === 0) return false;

  const looksLikeTransform = parts.every((part) => {
    const separator = part.indexOf("_");
    if (separator <= 0) return false;
    return TRANSFORM_KEYS.has(part.slice(0, separator).toLowerCase());
  });

  if (!looksLikeTransform) return false;
  // When the segment is the entire path after `/upload/` it could be either a
  // transform or a version-less public id (`/upload/f_auto_banner.jpg`). Only
  // treat it as a transform when it does not look like a filename.
  if (!hasMoreSegments) return !/\.[a-z0-9]{2,5}$/i.test(segment);

  return true;
}

function splitUploadPath(rest: string) {
  const segments = rest.split("/");
  const first = segments[0] ?? "";

  if (!first || !isTransformSegment(first, segments.length > 1)) {
    return { transform: "", path: rest };
  }

  return {
    transform: first,
    path: segments.slice(1).join("/"),
  };
}

function clampWidth(value: number) {
  return Math.max(1, Math.round(value));
}

/**
 * Add `f_auto,q_auto,w_<width>` (plus optional height/crop) to a Cloudinary
 * image URL. Any transformation already present is preserved and de-duplicated.
 */
export function cloudinaryImage(
  src: string,
  width: number,
  options: CloudinaryImageOptions = {},
): string {
  if (!src || !Number.isFinite(width)) return src;

  let url: URL;
  try {
    url = new URL(src);
  } catch {
    // Relative or local paths (`/images/hero.jpg`) are not Cloudinary assets.
    return src;
  }

  if (url.hostname !== CLOUDINARY_HOSTNAME) return src;

  const markerIndex = url.pathname.indexOf(UPLOAD_MARKER);
  if (markerIndex === -1) return src;

  const prefix = url.pathname.slice(0, markerIndex + UPLOAD_MARKER.length);
  const rest = url.pathname.slice(markerIndex + UPLOAD_MARKER.length);
  if (!rest) return src;

  const { transform, path } = splitUploadPath(rest);
  const params = new Map<string, string>();

  if (transform) {
    for (const part of transform.split(",")) {
      const separator = part.indexOf("_");
      if (separator > 0) {
        params.set(part.slice(0, separator).toLowerCase(), part.slice(separator + 1));
      }
    }
  }

  params.set("f", options.format ?? "auto");
  params.set(
    "q",
    options.quality !== undefined ? String(options.quality) : "auto",
  );
  params.set("w", String(clampWidth(width)));

  if (options.height !== undefined && Number.isFinite(options.height)) {
    params.set("h", String(clampWidth(options.height)));
    if (!options.crop) params.set("c", "fill");
  }

  if (options.crop) params.set("c", options.crop);
  if (options.gravity) params.set("g", options.gravity);
  if (!params.has("c")) params.set("c", "limit");

  const order = ["f", "q", "w", "h", "c", "g"];
  const ordered = [
    ...order.filter((key) => params.has(key)),
    ...Array.from(params.keys()).filter((key) => !order.includes(key)),
  ];

  url.pathname = `${prefix}${ordered
    .map((key) => `${key}_${params.get(key)}`)
    .join(",")}/${path}`;

  return url.toString();
}
