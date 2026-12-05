import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa6";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

function whatsappUrl(value?: string) {
  const digits = (value ?? siteConfig.whatsapp).replace(/\D/g, "");
  return `https://wa.me/${digits || "8801632631133"}`;
}

export function SocialLinks({
  className,
  tone = "dark",
  size = "md",
  facebook,
  instagram,
  whatsapp,
}: {
  className?: string;
  tone?: "dark" | "light";
  size?: "sm" | "md";
  facebook?: string;
  instagram?: string;
  whatsapp?: string;
}) {
  const links = [
    {
      label: "Facebook",
      href: facebook || siteConfig.facebook,
      icon: FaFacebookF,
    },
    {
      label: "Instagram",
      href: instagram || siteConfig.instagram,
      icon: FaInstagram,
    },
    {
      label: "WhatsApp",
      href: whatsappUrl(whatsapp),
      icon: FaWhatsapp,
    },
  ];

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {links.map(({ label, href, icon: Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          className={cn(
            "flex items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            size === "sm" ? "size-10 sm:size-8" : "size-11 sm:size-9",
            tone === "light"
              ? "border-white/40 text-white hover:border-white hover:bg-white hover:text-ink"
              : "border-ink/30 text-ink hover:border-ink hover:bg-ink hover:text-white",
          )}
        >
          <Icon className={size === "sm" ? "size-3.5" : "size-4"} />
        </a>
      ))}
    </div>
  );
}
