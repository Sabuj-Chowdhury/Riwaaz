"use client";

import { create } from "zustand";
import {
  persist,
  type PersistStorage,
  type StorageValue,
} from "zustand/middleware";
import type { ProductCard, Size, StockStatus } from "@/types/api";

const CART_STORAGE_KEY = "riwaaz-cart";
const CART_STORAGE_VERSION = 2;
const MAX_QUANTITY = 99;

export const CART_SIZES: readonly Size[] = ["S", "M", "L"];

export interface CartItem {
  /** Stable key for a product + size combination. */
  lineId: string;
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  size: Size | "";
  quantity: number;
  stockStatus: StockStatus;
}

interface CartState {
  items: CartItem[];
  addItem: (product: ProductCard, size?: Size | "", quantity?: number) => void;
  removeItem: (lineId: string) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  increment: (lineId: string) => void;
  decrement: (lineId: string) => void;
  clear: () => void;
}

type CartPersisted = Pick<CartState, "items">;

/** One cart line per product + size. The empty size uses `default`. */
export function cartLineId(productId: string, size: Size | "" = ""): string {
  return `${productId}::${size || "default"}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function firstImage(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (Array.isArray(value)) {
      const image = value.find(
        (entry): entry is string => typeof entry === "string" && Boolean(entry.trim()),
      );
      if (image) return image.trim();
    }
  }
  return undefined;
}

function parseSize(value: unknown): Size | "" {
  if (typeof value !== "string") return "";
  const candidate = value.trim().toUpperCase();
  return (CART_SIZES as readonly string[]).includes(candidate)
    ? (candidate as Size)
    : "";
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(value)));
}

/**
 * Normalises anything found in localStorage (including the pre-size cart
 * shape) into valid cart items. Rows without a size become their own
 * `default` line, duplicate product + size lines are merged, and invalid
 * rows are dropped rather than crashing the page.
 */
export function normalizeCartItems(input: unknown): CartItem[] {
  if (!Array.isArray(input)) return [];

  const byLineId = new Map<string, CartItem>();

  for (const raw of input) {
    if (!isRecord(raw)) continue;

    const nestedProduct = isRecord(raw.product) ? raw.product : undefined;

    const productId = firstString(
      raw.productId,
      raw._id,
      raw.id,
      nestedProduct?._id,
      nestedProduct?.productId,
    );
    const name = firstString(raw.name, raw.title, nestedProduct?.name);
    const price = toNumber(raw.price ?? nestedProduct?.price);
    if (!productId || !name || price === undefined || price < 0) continue;

    const quantity = clampQuantity(
      toNumber(raw.quantity ?? raw.qty) ?? 1,
    );
    const slug = firstString(raw.slug, nestedProduct?.slug) ?? productId;
    const image =
      firstImage(raw.image, raw.images, nestedProduct?.images) ?? "";
    const size = parseSize(raw.size);
    const lineId = cartLineId(productId, size);
    const stockStatus: StockStatus =
      raw.stockStatus === "OUT_OF_STOCK" ? "OUT_OF_STOCK" : "IN_STOCK";

    const previous = byLineId.get(lineId);
    byLineId.set(lineId, {
      lineId,
      productId,
      slug,
      name,
      price,
      image,
      size,
      quantity: previous
        ? clampQuantity(previous.quantity + quantity)
        : quantity,
      stockStatus,
    });
  }

  return [...byLineId.values()];
}

function persistedItems(persisted: unknown): unknown {
  if (Array.isArray(persisted)) return persisted;
  if (!isRecord(persisted)) return [];
  if (Array.isArray(persisted.items)) return persisted.items;
  if (Array.isArray(persisted.cart)) return persisted.cart;
  if (isRecord(persisted.state)) return persistedItems(persisted.state);
  return [];
}

const cartStorage: PersistStorage<CartPersisted> = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(name);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed) || !("state" in parsed)) return null;
      return parsed as StorageValue<CartPersisted>;
    } catch {
      // Corrupt or inaccessible storage should never break the cart page.
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // Private mode or a full quota: keep the in-memory cart working.
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage failures.
    }
  },
};

export const useCartStore = create<CartState>()(
  persist<CartState, [], [], CartPersisted>(
    (set, get) => ({
      items: [],
      addItem: (product, size = "", quantity = 1) =>
        set((state) => {
          if (product.stockStatus === "OUT_OF_STOCK") return state;
          if (!Number.isFinite(quantity) || quantity <= 0) return state;

          const amount = clampQuantity(quantity);
          const lineId = cartLineId(product._id, size);
          const existing = state.items.find((item) => item.lineId === lineId);

          if (existing) {
            return {
              items: state.items.map((item) =>
                item.lineId === lineId
                  ? {
                      ...item,
                      quantity: clampQuantity(item.quantity + amount),
                    }
                  : item,
              ),
            };
          }

          return {
            items: [
              ...state.items,
              {
                lineId,
                productId: product._id,
                slug: product.slug,
                name: product.name,
                price: product.price,
                image: product.images[0] ?? "",
                size,
                quantity: amount,
                stockStatus: product.stockStatus,
              },
            ],
          };
        }),
      removeItem: (lineId) =>
        set((state) => ({
          items: state.items.filter((item) => item.lineId !== lineId),
        })),
      setQuantity: (lineId, quantity) =>
        set((state) => {
          if (!Number.isFinite(quantity) || quantity <= 0) {
            return {
              items: state.items.filter((item) => item.lineId !== lineId),
            };
          }

          return {
            items: state.items.map((item) =>
              item.lineId === lineId
                ? { ...item, quantity: clampQuantity(quantity) }
                : item,
            ),
          };
        }),
      increment: (lineId) => {
        const item = get().items.find((entry) => entry.lineId === lineId);
        if (!item) return;
        get().setQuantity(lineId, item.quantity + 1);
      },
      decrement: (lineId) => {
        const item = get().items.find((entry) => entry.lineId === lineId);
        if (!item) return;
        if (item.quantity <= 1) {
          get().removeItem(lineId);
          return;
        }
        get().setQuantity(lineId, item.quantity - 1);
      },
      clear: () => set({ items: [] }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: CART_STORAGE_VERSION,
      storage: cartStorage,
      partialize: (state) => ({ items: state.items }),
      migrate: (persisted) => ({
        items: normalizeCartItems(persistedItems(persisted)),
      }),
      merge: (persisted, current) => ({
        ...current,
        items: normalizeCartItems(persistedItems(persisted)),
      }),
    },
  ),
);

export function cartCount(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function cartLineTotal(item: CartItem) {
  return item.price * item.quantity;
}

export { CART_STORAGE_KEY, MAX_QUANTITY };
