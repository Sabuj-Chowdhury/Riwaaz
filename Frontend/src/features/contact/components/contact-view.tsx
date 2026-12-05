import type { ReactNode } from "react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa6";
import { Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import type { SiteSettings } from "@/types/api";
import { buildWhatsAppHref, toTelHref } from "../links";
import { ContactMap } from "./contact-map";

const detailLink =
  "inline-flex min-h-11 items-center break-words text-ink underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:underline focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

const primaryAction =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-white transition-colors hover:bg-ink/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

const secondaryAction =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-cream";

function ContactCard({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="md:border-l md:border-ink/10 md:pl-8 md:first:border-l-0 md:first:pl-0">
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-full border border-ink/25 text-ink"
      >
        <Icon className="size-5" strokeWidth={1.5} />
      </span>
      <h2 className="mt-5 font-serif text-xl leading-6">{title}</h2>
      <div className="mt-2 text-sm leading-6 text-body">{children}</div>
    </article>
  );
}

export function ContactView({ settings }: { settings: SiteSettings }) {
  const phones = settings.phones.filter((phone) => phone.trim().length > 0);
  const whatsappHref = buildWhatsAppHref(settings.whatsapp);
  const instagramHref = settings.instagram.trim();

  return (
    <div>
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-widest text-body">Get in touch</p>
        <h1 className="mt-3 text-4xl leading-none sm:text-5xl lg:text-6xl">
          Contact Us
        </h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-body">
          Questions about a piece, sizing or an order? Reach us directly — we are
          glad to help.
        </p>
      </header>

      <section
        aria-labelledby="contact-details-heading"
        className="mt-8 rounded-3xl bg-cream p-6 sm:p-10 lg:mt-12 lg:p-14"
      >
        <h2 id="contact-details-heading" className="sr-only">
          Contact details
        </h2>

        <div className="grid gap-10 md:grid-cols-3 md:gap-8">
          <ContactCard icon={MapPin} title="Address">
            <p className="whitespace-pre-line">{settings.address}</p>
          </ContactCard>

          <ContactCard icon={Phone} title="Phone">
            {phones.length > 0 ? (
              <ul className="space-y-1">
                {phones.map((phone) => (
                  <li key={phone}>
                    <a href={toTelHref(phone)} className={detailLink}>
                      {phone}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Message us on WhatsApp.</p>
            )}
          </ContactCard>

          <ContactCard icon={Mail} title="Email">
            <a href={`mailto:${settings.email}`} className={detailLink}>
              {settings.email}
            </a>
          </ContactCard>
        </div>

        <div className="mt-10 flex flex-col gap-5 border-t border-ink/10 pt-8 sm:flex-row sm:items-center sm:justify-between lg:mt-12">
          <div>
            <h2 className="font-serif text-xl leading-6">Message us</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-body">
              Send a message for sizing help, order updates or anything else.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className={primaryAction}
            >
              <FaWhatsapp className="size-4" aria-hidden="true" />
              WhatsApp
            </a>
            {instagramHref ? (
              <a
                href={instagramHref}
                target="_blank"
                rel="noreferrer"
                className={secondaryAction}
              >
                <FaInstagram className="size-4" aria-hidden="true" />
                Instagram
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <ContactMap />
    </div>
  );
}
