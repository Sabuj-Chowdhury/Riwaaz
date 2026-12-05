import type { SiteSettings } from "@/types/api";

export const DELIVERY_NOTE = "Delivery charge will be confirmed in chat.";
export const FALLBACK_WHATSAPP = "+8801632631133";
export const FALLBACK_MESSENGER = "https://m.me/61585639251682";
export const FALLBACK_INSTAGRAM = "https://ig.me/m/riwaaz_bd";

const FALLBACK_WHATSAPP_DIGITS = "8801632631133";
const FALLBACK_INSTAGRAM_HANDLE = "riwaaz_bd";

const bdt = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

/** Currency used inside the order message. The contract shows `৳28,500`. */
export function formatBdt(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `৳${bdt.format(safe)}`;
}

export interface OrderLine {
  name: string;
  price: number;
  quantity: number;
  /** Optional size label, for example: S, M, L. */
  size?: string;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  address: string;
  note?: string;
}

export function orderSubtotal(items: readonly OrderLine[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

/**
 * Builds the exact local order handoff text from API contract §11.
 * Nothing is sent to our backend; this string is only used in the chat link.
 */
export function buildOrderText(
  items: readonly OrderLine[],
  customer: OrderCustomer,
): string {
  const lines = items.map((item, index) => {
    const size = item.size?.trim();
    const sizePart = size ? ` — Size ${size}` : "";
    return `${index + 1}. ${item.name}${sizePart} — ${item.quantity} × ${formatBdt(item.price)}`;
  });

  const parts = ["New Riwaaz order", ""];
  if (lines.length > 0) {
    parts.push(lines.join("\n"), "");
  }

  parts.push(
    `Subtotal: ${formatBdt(orderSubtotal(items))}`,
    "",
    `Name: ${customer.name.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Address: ${customer.address.trim()}`,
    `Note: ${customer.note?.trim() || "—"}`,
    "",
    DELIVERY_NOTE,
  );

  return parts.join("\n");
}

/** WhatsApp accepts digits only, with the country code included. */
export function normalizeWhatsAppNumber(value: string | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "");
  if (!digits) return FALLBACK_WHATSAPP_DIGITS;

  const withoutPrefix = digits.startsWith("00") ? digits.slice(2) : digits;
  if (withoutPrefix.length === 11 && withoutPrefix.startsWith("0")) {
    return `880${withoutPrefix.slice(1)}`;
  }

  return withoutPrefix;
}

export function buildWhatsAppUrl(
  whatsapp: string | undefined,
  orderText: string,
): string {
  return `https://wa.me/${normalizeWhatsAppNumber(whatsapp)}?text=${encodeURIComponent(orderText)}`;
}

export function resolveMessengerUrl(value: string | undefined): string {
  const candidate = value?.trim();
  if (candidate && /^https?:\/\/(?:www\.)?(?:m\.me|messenger\.com)\//i.test(candidate)) {
    return candidate;
  }
  return FALLBACK_MESSENGER;
}

export function resolveInstagramUrl(value: string | undefined): string {
  const candidate = value?.trim() ?? "";

  if (/^https?:\/\/ig\.me\/m\/[\w.]+/i.test(candidate)) {
    return candidate;
  }

  const profileMatch = candidate.match(/instagram\.com\/([\w.]+)/i);
  const handle = profileMatch?.[1]
    ?? (candidate.startsWith("@") ? candidate.slice(1) : undefined)
    ?? (/^[\w.]+$/.test(candidate) ? candidate : undefined);

  return `https://ig.me/m/${handle || FALLBACK_INSTAGRAM_HANDLE}`;
}

export interface ChannelLinks {
  whatsapp: string;
  messenger: string;
  instagram: string;
}

export function resolveChannelLinks(
  settings: Pick<SiteSettings, "whatsapp" | "messenger" | "instagram">,
  orderText: string,
): ChannelLinks {
  return {
    whatsapp: buildWhatsAppUrl(settings.whatsapp, orderText),
    messenger: resolveMessengerUrl(settings.messenger),
    instagram: resolveInstagramUrl(settings.instagram),
  };
}

/**
 * Copies text with the async Clipboard API and falls back to the hidden
 * textarea + `execCommand("copy")` path for older browsers and non-secure
 * contexts. Returns whether the copy succeeded.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy path.
    }
  }

  if (typeof document === "undefined") return false;

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    const copied =
      typeof document.execCommand === "function"
        ? document.execCommand("copy")
        : false;

    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
