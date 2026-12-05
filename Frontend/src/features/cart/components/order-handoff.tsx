"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { FaFacebookMessenger, FaInstagram, FaWhatsapp } from "react-icons/fa6";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildOrderText,
  copyTextToClipboard,
  resolveChannelLinks,
} from "@/lib/order-channels";
import { type CartItem } from "@/stores/cart";
import type { SiteSettings } from "@/types/api";
import {
  DELIVERY_FIELD_ORDER,
  deliverySchema,
  emptyDeliveryValues,
  type DeliveryFormValues,
} from "../schema";

const fieldClass =
  "h-11 rounded-none border-body/70 bg-white px-3 text-base placeholder:text-body focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-invalid:border-ink aria-invalid:ring-ring/20 sm:h-11 sm:px-3 md:text-base";

const errorClass = "mt-1.5 text-xs leading-5 text-ink";

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className={errorClass}>
      {message}
    </p>
  );
}

export function OrderHandoff({
  items,
  settings,
}: {
  items: CartItem[];
  settings: SiteSettings;
}) {
  const {
    register,
    control,
    trigger,
    setFocus,
    getFieldState,
    formState: { errors },
  } = useForm<DeliveryFormValues>({
    resolver: zodResolver(deliverySchema),
    defaultValues: emptyDeliveryValues,
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const watchedValues = useWatch({ control });
  const values: DeliveryFormValues = {
    ...emptyDeliveryValues,
    ...watchedValues,
  };
  const parsed = deliverySchema.safeParse(values);
  const customer = parsed.success ? parsed.data : values;
  const orderText = buildOrderText(items, customer);
  const links = resolveChannelLinks(settings, orderText);

  async function revealErrors() {
    const valid = await trigger();
    if (valid) return;

    const firstInvalid = DELIVERY_FIELD_ORDER.find(
      (field) => getFieldState(field).invalid,
    );
    if (firstInvalid) setFocus(firstInvalid);
  }

  function handleCopyChannel(url: string) {
    if (!parsed.success) {
      void revealErrors();
      return;
    }

    window.open(url, "_blank", "noopener,noreferrer");
    void copyTextToClipboard(orderText).then((copied) => {
      if (copied) {
        toast.success("Order copied — paste it in the chat.", {
          position: "top-center",
        });
      } else {
        toast.error(
          "Could not copy the order. Use “Preview order message” below.",
          { position: "top-center" },
        );
      }
    });
  }

  function handleWhatsAppClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!parsed.success) {
      event.preventDefault();
      void revealErrors();
    }
  }

  return (
    <section
      id="place-order"
      tabIndex={-1}
      aria-labelledby="order-handoff-title"
      className="scroll-mt-24 border border-line p-5 focus-visible:outline-none sm:p-6"
    >
      <h2 id="order-handoff-title" className="text-xl leading-6">
        Delivery details
      </h2>
      <p className="mt-2 text-sm leading-6 text-body">
        We build your order into a chat message. Nothing is stored on this
        site, and delivery is confirmed with you in the conversation.
      </p>

      <form
        className="mt-5 grid gap-4"
        noValidate
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div>
            <Label htmlFor="delivery-name" className="mb-2">
              Name
            </Label>
            <Input
              id="delivery-name"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              aria-required="true"
              className={fieldClass}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "delivery-name-error" : undefined}
              {...register("name")}
            />
            <FieldError id="delivery-name-error" message={errors.name?.message} />
          </div>

          <div>
            <Label htmlFor="delivery-phone" className="mb-2">
              Phone
            </Label>
            <Input
              id="delivery-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+880 1XXX-XXXXXX"
              aria-required="true"
              className={fieldClass}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "delivery-phone-error" : undefined}
              {...register("phone")}
            />
            <FieldError
              id="delivery-phone-error"
              message={errors.phone?.message}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="delivery-address" className="mb-2">
            Address
          </Label>
          <Textarea
            id="delivery-address"
            autoComplete="street-address"
            placeholder="House, road, area, city"
            aria-required="true"
            className={`${fieldClass} min-h-24 py-2.5`}
            aria-invalid={Boolean(errors.address)}
            aria-describedby={
              errors.address ? "delivery-address-error" : undefined
            }
            {...register("address")}
          />
          <FieldError
            id="delivery-address-error"
            message={errors.address?.message}
          />
        </div>

        <div>
          <Label htmlFor="delivery-note" className="mb-2">
            Note <span className="font-normal text-body">(optional)</span>
          </Label>
          <Textarea
            id="delivery-note"
            placeholder="Anything we should know about your order?"
            className={fieldClass}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={errors.note ? "delivery-note-error" : undefined}
            {...register("note")}
          />
          <FieldError id="delivery-note-error" message={errors.note?.message} />
        </div>
      </form>

      <div className="mt-6 border-t border-line pt-5">
        <h3 className="text-base font-medium">Place your order</h3>
        <p className="mt-1 text-xs leading-5 text-body">
          WhatsApp opens with your order ready to send. Messenger and Instagram
          copy the order for you to paste.
        </p>

        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppClick}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 bg-ink px-4 text-sm font-medium text-white transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <FaWhatsapp className="size-4" aria-hidden="true" />
          Order on WhatsApp
        </a>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopyChannel(links.messenger)}
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-ink px-3 text-sm font-medium text-ink transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FaFacebookMessenger className="size-4" aria-hidden="true" />
            Messenger
          </button>
          <button
            type="button"
            onClick={() => handleCopyChannel(links.instagram)}
            className="inline-flex min-h-11 items-center justify-center gap-2 border border-ink px-3 text-sm font-medium text-ink transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FaInstagram className="size-4" aria-hidden="true" />
            Instagram
          </button>
        </div>
      </div>

      <details className="mt-5 border-t border-line pt-4">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          Preview order message
        </summary>
        <pre
          id="order-preview"
          className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap break-words bg-cream-deep p-3 text-xs leading-5"
        >
          {orderText}
        </pre>
      </details>
    </section>
  );
}
