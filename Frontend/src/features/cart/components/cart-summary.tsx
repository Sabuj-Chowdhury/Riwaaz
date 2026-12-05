import { Price } from "@/components/shared/price";
import { DELIVERY_NOTE } from "@/lib/order-channels";
import { cartSubtotal, type CartItem } from "@/stores/cart";

export function CartSummary({ items }: { items: CartItem[] }) {
  const subtotal = cartSubtotal(items);

  return (
    <section
      aria-labelledby="cart-summary-title"
      className="border border-line bg-cream p-5 sm:p-6"
    >
      <h2 id="cart-summary-title" className="text-xl leading-6">
        Order summary
      </h2>

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt>Subtotal</dt>
          <dd>
            <Price value={subtotal} />
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt>Delivery</dt>
          <dd className="max-w-48 text-right text-body">Confirmed in chat</dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-base font-medium">
        <span>Total</span>
        <Price value={subtotal} />
      </div>

      <p className="mt-3 text-xs leading-5 text-body">{DELIVERY_NOTE}</p>
    </section>
  );
}
