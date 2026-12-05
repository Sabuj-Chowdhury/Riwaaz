import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { AboutPage } from "@/features/about/components/about-page";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Riwaaz is a menswear house rooted in quiet craftsmanship, cultural heritage and limited, considered production.",
  alternates: {
    canonical: `${siteConfig.url}/about-us`,
  },
  openGraph: {
    type: "website",
    url: `${siteConfig.url}/about-us`,
    title: `About Us — ${siteConfig.name}`,
    description:
      "Quiet craftsmanship, cultural roots and hand-finished detail in limited, considered menswear.",
    images: ["/images/about/hero.jpg"],
  },
};

export default function AboutUsPage() {
  return <AboutPage />;
}
