import { z } from "zod";

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} is required`).max(max);

const httpsUrl = (label: string) =>
  z
    .string()
    .trim()
    .url(`${label} must be a valid URL`)
    .refine(
      (value) => value.startsWith("https://"),
      `${label} must use https`,
    );

const phoneSchema = z
  .string()
  .trim()
  .min(6, "Phone number is too short")
  .max(30, "Phone number is too long");

export const settingsSchema = z.object({
  logoLight: z.string().trim().max(2048).optional(),
  logoDark: z.string().trim().max(2048).optional(),
  favicon: z.string().trim().max(2048).optional(),
  email: z.email("Email is not valid").max(200),
  phones: z.array(phoneSchema).min(1, "At least one phone number is required").max(10),
  whatsapp: phoneSchema,
  messenger: httpsUrl("Messenger link"),
  instagram: httpsUrl("Instagram link"),
  facebook: httpsUrl("Facebook link"),
  address: text(1, 300, "Address"),
  footerBlurb: text(1, 1000, "Footer blurb"),
  seoTitle: text(1, 120, "SEO title"),
  seoDescription: text(1, 300, "SEO description"),
  copyright: text(1, 200, "Copyright"),
});

export const updateSettingsSchema = settingsSchema.partial();

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
