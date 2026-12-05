import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid collection id");

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} is required`).max(max);

const relativeHrefSchema = z
  .string()
  .trim()
  .min(1, "Hero CTA href is required")
  .max(300)
  .refine(
    (value) => value.startsWith("/") && !value.startsWith("//"),
    "Hero CTA href must be a relative path beginning with /",
  );

export const heroSchema = z.object({
  // Optional while a new image is uploaded as multipart `file`. On update the
  // service falls back to the existing image when neither is supplied.
  image: z.string().trim().max(2048).optional(),
  eyebrow: text(1, 80, "Hero eyebrow"),
  title: text(1, 120, "Hero title"),
  subtitle: text(1, 200, "Hero subtitle"),
  ctaLabel: text(1, 80, "Hero CTA label"),
  ctaHref: relativeHrefSchema,
});

export const homeSectionSchema = z.object({
  title: text(1, 120, "Section title"),
  collection: objectIdSchema,
  limit: z.coerce.number().int().min(1).max(24),
  displayOrder: z.coerce.number().int().min(0),
  isActive: z.boolean().default(true),
  showShopAll: z.boolean().default(true),
});

export const updateHomepageSchema = z.object({
  hero: heroSchema,
  sections: z.array(homeSectionSchema).max(20),
});

export type UpdateHomepageInput = z.infer<typeof updateHomepageSchema>;
