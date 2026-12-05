import Link from "next/link";
import { RiwaazLogo } from "@/components/brand/riwaaz-logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center">
      <RiwaazLogo variant="lockup" width={180} />
      <p className="mt-10 text-sm uppercase tracking-[0.25em] text-body">404</p>
      <h1 className="mt-3 text-4xl">This page has moved on.</h1>
      <p className="mt-4 max-w-md text-sm leading-6 text-body">
        The piece or page you were looking for is no longer here. Explore the current collection instead.
      </p>
      <Link
        href="/products"
        className="mt-8 border border-ink px-7 py-3 text-sm font-medium transition-colors hover:bg-ink hover:text-white"
      >
        Explore Products
      </Link>
    </main>
  );
}
