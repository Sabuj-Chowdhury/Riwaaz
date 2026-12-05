"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { ArrowUpRight, CircleX, Clock, Search, X } from "lucide-react";
import { Price } from "@/components/shared/price";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
  removeRecentSearch,
} from "./recent-searches";

type SearchStatus = "idle" | "loading" | "success" | "error";

interface SearchResult {
  _id: string;
  name: string;
  slug: string;
  price: number;
  image: string;
}

const SEARCH_TRIGGER_SELECTORS = [
  'header a[aria-label="Search products"]',
  'header button[aria-label="Search products"]',
  'a[href*="search=1"]',
];

function findSearchTrigger(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  for (const selector of SEARCH_TRIGGER_SELECTORS) {
    const element = document.querySelector<HTMLElement>(selector);
    if (element) return element;
  }
  return null;
}

/**
 * The header link that set `search=1` stays mounted across the client-side
 * navigation, so it is usually the active element when the overlay mounts.
 * Fall back to the header trigger for browsers that do not focus links on click.
 */
function resolveOpener(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const active = document.activeElement;
  if (
    active instanceof HTMLElement &&
    active !== document.body &&
    active !== document.documentElement
  ) {
    return active;
  }
  return findSearchTrigger();
}

function isSearchResult(value: unknown): value is SearchResult {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row._id === "string" &&
    typeof row.name === "string" &&
    typeof row.slug === "string" &&
    typeof row.price === "number" &&
    typeof row.image === "string"
  );
}

function readResults(payload: unknown): SearchResult[] {
  if (typeof payload !== "object" || payload === null) return [];
  const list = (payload as Record<string, unknown>).results;
  if (!Array.isArray(list)) return [];
  return list.filter(isSearchResult);
}

function buildCloseUrl(): string {
  const params = new URLSearchParams(window.location.search);
  params.delete("search");
  params.delete("q");
  const query = params.toString();
  return `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
}

export function SearchOverlay({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState<SearchStatus>(() =>
    initialQuery.trim().length >= 2 ? "loading" : "idle",
  );
  const [results, setResults] = useState<SearchResult[]>([]);
  const [recent, setRecent] = useState<string[]>(() => readRecentSearches());
  const [reloadKey, setReloadKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const closingRef = useRef(false);

  if (openerRef.current === null) {
    openerRef.current = resolveOpener();
  }

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const nextUrl = buildCloseUrl();
    startTransition(() => {
      router.replace(nextUrl, { scroll: false });
    });
  }, [router]);

  // Return focus only for an explicit close. Following a result link moves to a
  // new page, where restoring focus to the old header trigger would be wrong.
  useEffect(() => {
    return () => {
      if (!closingRef.current) return;
      const opener = openerRef.current;
      window.requestAnimationFrame(() => {
        const target =
          opener && opener.isConnected ? opener : findSearchTrigger();
        target?.focus({ preventScroll: true });
      });
    };
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Search request failed");
          return readResults(await response.json());
        })
        .then((nextResults) => {
          if (controller.signal.aborted) return;
          setResults(nextResults);
          setStatus("success");
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          setStatus("error");
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, reloadKey]);

  function changeQuery(value: string) {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      setStatus("idle");
    } else {
      setStatus("loading");
    }
  }

  function remember(term: string) {
    const trimmed = term.trim();
    if (trimmed.length >= 2) setRecent(addRecentSearch(trimmed));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    remember(query);
    setStatus("loading");
    setReloadKey((key) => key + 1);
  }

  function chooseRecent(term: string) {
    setQuery(term);
    setStatus("loading");
    inputRef.current?.focus();
  }

  function clearQuery() {
    setQuery("");
    setResults([]);
    setStatus("idle");
    inputRef.current?.focus();
  }

  function retry() {
    setStatus("loading");
    setReloadKey((key) => key + 1);
  }

  function onBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) close();
  }

  const term = query.trim();
  const showRecent = term.length < 2;

  return (
    <Dialog open onOpenChange={(nextOpen) => !nextOpen && close()}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
        className="inset-0 top-0 left-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-white p-0 ring-0 sm:max-w-none"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close search"
          className="absolute top-3 right-3 z-10 flex size-11 shrink-0 items-center justify-center text-ink transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:top-4 sm:right-4"
        >
          <X className="size-6" strokeWidth={1.5} aria-hidden />
        </button>
        <div
          onClick={onBackdropClick}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white"
        >
          <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 sm:px-6">
            <DialogHeader className="flex-row items-start justify-between gap-4 pt-5 pr-12 pb-6 sm:pt-8">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-widest text-body">
                  Search
                </p>
                <DialogTitle className="mt-2 font-serif text-3xl leading-none sm:text-4xl">
                  Search our site
                </DialogTitle>
              </div>
            </DialogHeader>
            <DialogDescription className="sr-only">
              Search the Riwaaz collection by product name or detail.
            </DialogDescription>

            <form
              onSubmit={submitSearch}
              role="search"
              className="flex items-center gap-3 border-b border-ink pb-1"
            >
              <Search className="size-5 shrink-0 text-body" aria-hidden />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(event) => changeQuery(event.target.value)}
                placeholder="Search pieces, fabrics, occasions"
                aria-label="Search products"
                autoFocus
                className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-body sm:text-xl [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={clearQuery}
                  aria-label="Clear search"
                  className="-mr-2 flex size-11 shrink-0 items-center justify-center text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <CircleX className="size-5" aria-hidden />
                </button>
              ) : null}
            </form>

            <div className="min-h-0 flex-1 py-6" aria-live="polite">
              {showRecent ? (
                recent.length > 0 ? (
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs uppercase tracking-widest text-body">
                        Recent searches
                      </p>
                      <button
                        type="button"
                        onClick={() => setRecent(clearRecentSearches())}
                        className="inline-flex min-h-11 items-center px-1 text-xs text-body underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        Clear
                      </button>
                    </div>
                    <ul className="mt-2">
                      {recent.map((item) => (
                        <li
                          key={item}
                          className="flex items-center justify-between gap-1 border-b border-line"
                        >
                          <button
                            type="button"
                            onClick={() => chooseRecent(item)}
                            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 text-left text-base transition-colors hover:text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            <Clock
                              className="size-4 shrink-0 text-body"
                              aria-hidden
                            />
                            <span className="truncate">{item}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRecent(removeRecentSearch(item))}
                            aria-label={`Remove ${item} from recent searches`}
                            className="flex size-11 shrink-0 items-center justify-center text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          >
                            <X className="size-4" aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <p className="text-lg">Search the collection</p>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-body">
                      Look for a piece by name, fabric or occasion. Try “panjabi”,
                      “festive” or “Aariz”.
                    </p>
                  </div>
                )
              ) : status === "loading" ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-4 py-1">
                      <Skeleton className="aspect-[3/4] w-14 shrink-0 rounded-none" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3.5 w-20" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : status === "error" ? (
                <div className="py-10 text-center">
                  <p className="text-lg">Search is unavailable right now</p>
                  <p className="mt-2 text-sm text-body">
                    Please try again in a moment.
                  </p>
                  <button
                    type="button"
                    onClick={retry}
                    className="mt-5 inline-flex h-11 items-center justify-center border border-ink px-6 text-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Try again
                  </button>
                </div>
              ) : results.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-lg">No pieces found for “{term}”</p>
                  <p className="mt-2 text-sm text-body">
                    Try a different name, or browse the full collection.
                  </p>
                  <button
                    type="button"
                    onClick={clearQuery}
                    className="mt-5 inline-flex h-11 items-center justify-center border border-ink px-6 text-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {results.map((result) => (
                    <li key={result._id}>
                      <Link
                        href={`/products/${result.slug}`}
                        onClick={() => {
                          remember(term);
                        }}
                        className="flex items-center gap-4 py-3 transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden bg-cream-deep">
                          {result.image ? (
                            <Image
                              src={result.image}
                              alt={`${result.name} — Riwaaz`}
                              fill
                              sizes="56px"
                              className="object-cover object-top"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base">{result.name}</p>
                          <Price
                            value={result.price}
                            className="mt-1 block text-sm text-body"
                          />
                        </div>
                        <ArrowUpRight
                          className="size-4 shrink-0 text-body"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
