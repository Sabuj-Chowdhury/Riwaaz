const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

if (!siteUrl) {
  throw new Error(
    "NEXT_PUBLIC_SITE_URL is not set. Add it to .env.local for local development or to the Vercel project environment for deployment.",
  );
}

export const siteConfig = {
  name: "Riwaaz",
  wordmark: "RIWAAZ",
  description:
    "Contemporary menswear from Dhaka. Panjabi, festive and signature pieces crafted with intention.",
  url: siteUrl,
  locale: "en_BD",
  currency: "BDT",
  email: "bdriwaaz@gmail.com",
  phones: ["+880 1632-631133", "+880 01843742952"],
  whatsapp: "+8801632631133",
  messenger: "https://m.me/61585639251682",
  instagram: "https://www.instagram.com/riwaaz_bd/",
  facebook: "https://www.facebook.com/p/Riwaaz-BD-61585639251682/",
  address: "Dhaka, Bangladesh",
  developer: {
    name: "Sabuj Chowdhury",
    url: "https://sabuj-chowdhury-portfolio.vercel.app",
  },
} as const;

export const brandCopy = {
  footerBlurb:
    "Riwaaz is a contemporary menswear label rooted in quiet craftsmanship, seasonal storytelling and considered detail.",
  copyright: "© 2026 RIWAAZ. All Rights Reserved.",
} as const;
