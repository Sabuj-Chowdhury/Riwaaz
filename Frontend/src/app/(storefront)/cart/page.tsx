import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { getFeaturedProducts, getSettings } from "@/features/catalog/repository";
import { CartIsland } from "@/features/cart/components/cart-island";

export const metadata: Metadata = {
  title: "Your Bag",
  description:
    "Review your Riwaaz pieces and send your order on WhatsApp, Messenger or Instagram.",
};

export default async function CartPage() {
  const [settings, suggestions] = await Promise.all([
    getSettings(),
    getFeaturedProducts(4),
  ]);

  return (
    <Container className="py-8 pb-28 lg:py-12 lg:pb-20">
      <header className="border-b border-line pb-6">
        <p className="text-xs uppercase tracking-widest text-body">Cart</p>
        <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">Your bag</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-body">
          Review your pieces, add your delivery details, and send the order in
          the chat app you prefer. Delivery charge is confirmed when we speak.
        </p>
      </header>

      <CartIsland settings={settings} suggestions={suggestions} />
    </Container>
  );
}
