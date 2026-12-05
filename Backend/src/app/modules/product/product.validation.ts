import { z } from "zod";
import {
  productSizes,
  productSorts,
  productStatuses,
  stockStatuses,
} from "./product.interface";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid collection id");

const optionalText = (max: number) =>
  z.string().trim().max(max).optional();

const sizesSchema = z
  .array(z.enum(productSizes))
  .max(3, "At most 3 sizes allowed")
  .refine((values) => new Set(values).size === values.length, {
    message: "Sizes must be unique",
  });

const productBaseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: optionalText(5000),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  collections: z.array(objectIdSchema).max(20).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  fabric: optionalText(300),
  careInstructions: optionalText(2000),
  deliveryInfo: optionalText(2000),
  returnPolicy: optionalText(2000),
  sizes: sizesSchema.optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});

export const createProductSchema = productBaseSchema.extend({
  collections: z.array(objectIdSchema).max(20).default([]),
  stockStatus: z.enum(stockStatuses).default("IN_STOCK"),
  sizes: sizesSchema.default([...productSizes]),
  status: z.enum(productStatuses).default("PUBLISHED"),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  isFeatured: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const updateProductSchema = productBaseSchema.partial().extend({
  stockStatus: z.enum(stockStatuses).optional(),
  status: z.enum(productStatuses).optional(),
  deleteImagesUrl: z.array(z.string().min(1)).max(20).optional(),
  // Ordered existing image URLs, used to persist admin drag/reorder actions.
  imagesOrder: z.array(z.string().min(1)).max(20).optional(),
});

const emptyToUndefined = (value: unknown) =>
  value === "" || value === undefined ? undefined : value;

export const productQuerySchema = z.object({
  search: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120).optional(),
  ),
  collection: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120).optional(),
  ),
  minPrice: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0).optional(),
  ),
  maxPrice: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(0).optional(),
  ),
  stockStatus: z.preprocess(
    emptyToUndefined,
    z.enum(stockStatuses).optional(),
  ),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(productSorts).default("newest"),
  ),
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).default(1),
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(48).default(12),
  ),
});

export const adminProductQuerySchema = productQuerySchema.extend({
  status: z.preprocess(
    emptyToUndefined,
    z.enum(productStatuses).optional(),
  ),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
