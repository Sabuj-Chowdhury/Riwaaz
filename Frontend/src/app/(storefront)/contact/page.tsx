import type { Metadata } from "next";
import { Container } from "@/components/shared/container";
import { ContactView } from "@/features/contact/components/contact-view";
import { getStorefrontSettings } from "@/lib/storefront-settings";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Riwaaz in Dhaka — call, email or message us on WhatsApp and Instagram for orders, sizing help and general questions.",
};

export default async function ContactPage() {
  const settings = await getStorefrontSettings();

  return (
    <Container className="py-10 pb-20 lg:py-16 lg:pb-24">
      <ContactView settings={settings} />
    </Container>
  );
}
