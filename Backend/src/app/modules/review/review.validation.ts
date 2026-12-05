import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid product id");

/** Comment is plain text; reject anything that looks like an HTML tag. */
const HTML_TAG_PATTERN = /<[^>]*>/;

const emptyToUndefined = (value: unknown) =>
  value === "" || value === undefined ? undefined : value;

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .email("Invalid email address")
    .optional(),
);

export const createReviewSchema = z.object({
  productId: objectIdSchema,
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  email: optionalEmail,
  rating: z.coerce
    .number()
    .int("Rating must be an integer")
    .min(1, "Rating must be between 1 and 5")
    .max(5, "Rating must be between 1 and 5"),
  comment: z
    .string()
    .trim()
    .min(5, "Comment must be at least 5 characters")
    .max(1000, "Comment must be at most 1000 characters")
    .refine((value) => !HTML_TAG_PATTERN.test(value), {
      message: "HTML is not allowed in comments",
    }),
});

export const updateReviewSchema = z.object({
  isVisible: z.boolean(),
});

export const adminReviewQuerySchema = z.object({
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).default(1),
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(48).default(12),
  ),
  isVisible: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
  ),
  product: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid product id")
      .optional(),
  ),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type AdminReviewQueryInput = z.infer<typeof adminReviewQuerySchema>;
