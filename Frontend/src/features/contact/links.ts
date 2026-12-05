import { siteConfig } from "@/config/site";

/** Build a dial-safe `tel:` href from a formatted phone number. */
export function toTelHref(phone: string): string {
  const trimmed = phone.trim();
  const hasCountryPrefix = trimmed.startsWith("+");
  let digits = trimmed.replace(/\D/g, "");

  // Settings store one number as "+880 0184…"; drop the redundant trunk zero
  // so the dial link is a valid international number.
  if (hasCountryPrefix && digits.startsWith("8800")) {
    digits = `880${digits.slice(4)}`;
  }

  return digits ? `tel:${hasCountryPrefix ? "+" : ""}${digits}` : "";
}

/**
 * Build the WhatsApp chat URL from the settings value. Settings may store a
 * plain number or an already-complete chat URL, so both shapes are accepted.
 */
export function buildWhatsAppHref(value: string): string {
  const trimmed = value.trim();

  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const digits = trimmed.replace(/\D/g, "") || siteConfig.whatsapp.replace(/\D/g, "");

  return `https://wa.me/${digits}`;
}
