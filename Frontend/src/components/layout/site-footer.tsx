import Link from "next/link";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";
import { Container } from "@/components/shared/container";
import { DeveloperCredit } from "@/components/shared/developer-credit";
import { SocialLinks } from "@/components/shared/social-links";
import { footerExplore } from "@/config/navigation";
import type { SiteSettings } from "@/types/api";

const linkClass =
  "inline-flex min-h-11 items-center transition-colors hover:text-white focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="bg-ink text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_0.7fr] lg:gap-16 lg:py-16">
        <div className="max-w-md sm:col-span-2 lg:col-span-1">
          {/*
            The footer's locked design uses the full supplied lockup, so the
            local white PNG stays instead of the settings-driven header logo.
            Footer copy, contact and socials still come from the settings
            document.
          */}
          <RiwaazLogo variant="lockup" tone="light" width={188} />
          <p className="mt-7 text-base leading-7 text-white/65">{settings.footerBlurb}</p>
          <p className="mt-6 text-sm text-white/70">{settings.address}</p>
          <SocialLinks
            tone="light"
            className="mt-6"
            facebook={settings.facebook}
            instagram={settings.instagram}
            whatsapp={settings.whatsapp}
          />
        </div>

        <nav aria-label="Footer explore">
          <h3 className="font-heading text-xl font-normal text-white">Explore</h3>
          <ul className="mt-3 text-sm text-white/65">
            {footerExplore.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Footer connect">
          <h3 className="font-heading text-xl font-normal text-white">Connect</h3>
          <ul className="mt-3 text-sm text-white/65">
            <li>
              <a href={`mailto:${settings.email}`} className={linkClass}>
                {settings.email}
              </a>
            </li>
            {settings.phones.map((phone) => (
              <li key={phone}>
                <a href={`tel:${phone.replace(/\s/g, "")}`} className={linkClass}>
                  {phone}
                </a>
              </li>
            ))}
            <li>
              <a
                href={settings.instagram}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href={settings.facebook}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                Facebook
              </a>
            </li>
          </ul>
        </nav>
      </Container>

      <Container>
        <div className="flex flex-col items-center justify-center gap-1.5 border-t border-white/15 py-7 text-center text-sm text-white/50 sm:flex-row sm:gap-2">
          <span>{settings.copyright}</span>
          <span aria-hidden className="hidden sm:inline">·</span>
          <DeveloperCredit />
        </div>
      </Container>
    </footer>
  );
}
