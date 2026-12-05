import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site";
import { ProductDetailView } from "@/features/product/components/product-detail-view";
import { ProductJsonLd } from "@/features/product/components/product-json-ld";
import { ProductLoadError } from "@/features/product/components/product-load-error";
import { getProductPageData } from "@/features/product/data";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductPageData(slug);

  if (!data) {
    return {
      title: "Product not found",
      robots: { index: false, follow: false },
    };
  }

  const { product } = data;
  const description =
    product.description?.trim() ||
    `${product.name} from the Riwaaz collection. ${siteConfig.description}`;
  const productUrl = `${siteConfig.url}/products/${product.slug}`;
  const image = product.images[0];
  const imageUrl = image ? new URL(image, siteConfig.url).toString() : undefined;
  const imageAlt = `${product.name} — ${siteConfig.name}`;

  return {
    title: product.name,
    description,
    alternates: {
      canonical: productUrl,
    },
    openGraph: {
      type: "website",
      url: productUrl,
      title: `${product.name} — ${siteConfig.name}`,
      description,
      images: imageUrl ? [{ url: imageUrl, alt: imageAlt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} — ${siteConfig.name}`,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  let data: Awaited<ReturnType<typeof getProductPageData>> = null;
  try {
    data = await getProductPageData(slug);
  } catch {
    return <ProductLoadError />;
  }

  if (!data) {
    notFound();
  }

  const { product, reviews } = data;

  return (
    <>
      <ProductJsonLd product={product} />
      <ProductDetailView product={product} reviews={reviews} />
    </>
  );
}
