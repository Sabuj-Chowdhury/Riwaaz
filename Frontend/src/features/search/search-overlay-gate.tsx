"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SearchOverlay } from "./search-overlay";

/**
 * Storefront-wide search overlay gate.
 *
 * Reads only the URL, so it can be mounted once at the storefront layout root
 * and works on every route. `useSearchParams` suspends on prerendered routes,
 * so the gate owns its Suspense boundary and callers can mount it directly.
 */
function SearchOverlayGateContent() {
  const searchParams = useSearchParams();

  if (searchParams.get("search") !== "1") return null;

  const initialQuery = searchParams.get("q") ?? "";

  // Keying by the initial term remounts the overlay when history navigation
  // changes `q`, without syncing state inside an effect.
  return <SearchOverlay key={initialQuery} initialQuery={initialQuery} />;
}

export function SearchOverlayGate() {
  return (
    <Suspense fallback={null}>
      <SearchOverlayGateContent />
    </Suspense>
  );
}
