import httpStatus from "http-status-codes";
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  deleteImagesFromCloudinary,
  uploadBufferToCloudinary,
} from "../../utils/upload";
import type {
  AdminSettingsRecord,
  SettingsFiles,
  SettingsRecord,
} from "./settings.interface";
import { SETTINGS_SINGLETON_KEY, Settings } from "./settings.model";
import type { UpdateSettingsInput } from "./settings.validation";

const PUBLIC_FIELDS = [
  "logoLight",
  "logoDark",
  "favicon",
  "email",
  "phones",
  "whatsapp",
  "messenger",
  "instagram",
  "facebook",
  "address",
  "footerBlurb",
  "seoTitle",
  "seoDescription",
  "copyright",
] as const;

type ImageField = "logoLight" | "logoDark" | "favicon";

const IMAGE_FIELDS: readonly ImageField[] = [
  "logoLight",
  "logoDark",
  "favicon",
];

const PUBLIC_PROJECTION = `${PUBLIC_FIELDS.join(" ")} -_id`;

export async function getPublicSettings(): Promise<SettingsRecord> {
  const settings = await Settings.findOne({
    key: SETTINGS_SINGLETON_KEY,
  })
    .select(PUBLIC_PROJECTION)
    .lean<SettingsRecord | null>();

  if (!settings) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Settings are not configured yet",
    );
  }

  return settings;
}

export async function updateSettings(
  payload: UpdateSettingsInput,
  files: SettingsFiles = {},
): Promise<AdminSettingsRecord> {
  const existing = await Settings.findOne({
    key: SETTINGS_SINGLETON_KEY,
  }).lean<AdminSettingsRecord | null>();

  const updates: Record<string, unknown> = {};

  for (const field of PUBLIC_FIELDS) {
    const value = payload[field];
    if (value !== undefined) {
      updates[field] = value;
    }
  }

  const folder = `${env.CLOUDINARY_FOLDER}/settings`;
  const uploadedUrls: string[] = [];

  try {
    for (const field of IMAGE_FIELDS) {
      const file = files[field];
      if (!file) continue;

      const uploaded = await uploadBufferToCloudinary(file.buffer, { folder });
      uploadedUrls.push(uploaded.url);
      updates[field] = uploaded.url;
    }

    if (existing && Object.keys(updates).length === 0) {
      return existing;
    }

    if (!existing && Object.keys(updates).length === 0) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Settings payload is required",
      );
    }

    if (!existing) {
      // Update validators only cover paths present in `$set`, so validate a
      // full candidate document before the upsert can insert a partial one.
      const candidate = new Settings({
        ...updates,
        key: SETTINGS_SINGLETON_KEY,
      });
      await candidate.validate();
    }

    const saved = await Settings.findOneAndUpdate(
      { key: SETTINGS_SINGLETON_KEY },
      {
        $set: updates,
        $setOnInsert: { key: SETTINGS_SINGLETON_KEY },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).lean<AdminSettingsRecord | null>();

    if (!saved) {
      throw new AppError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Settings could not be saved",
      );
    }

    if (existing) {
      const newValues = new Set(
        IMAGE_FIELDS.map((field) => saved[field]).filter(Boolean),
      );
      const replaced = IMAGE_FIELDS.map((field) => existing[field]).filter(
        (url): url is string => Boolean(url) && !newValues.has(url),
      );
      if (replaced.length > 0) {
        await deleteImagesFromCloudinary(replaced);
      }
    }

    return saved;
  } catch (error) {
    if (uploadedUrls.length > 0) {
      await deleteImagesFromCloudinary(uploadedUrls);
    }
    throw error;
  }
}
