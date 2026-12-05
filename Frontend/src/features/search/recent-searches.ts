const STORAGE_KEY = "riwaaz.recent-searches";
const MAX_RECENT = 5;

function normalize(term: string): string {
  return term.trim().replace(/\s+/g, " ").slice(0, 80);
}

function persist(terms: string[]): string[] {
  if (typeof window === "undefined") return terms;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(terms));
  } catch {
    // Storage can be unavailable in private browsing; recent searches are optional.
  }
  return terms;
}

export function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((term): term is string => typeof term === "string")
      .map(normalize)
      .filter((term) => term.length > 0)
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function addRecentSearch(term: string): string[] {
  const normalized = normalize(term);
  if (!normalized) return readRecentSearches();
  const existing = readRecentSearches().filter(
    (item) => item.toLowerCase() !== normalized.toLowerCase(),
  );
  return persist([normalized, ...existing].slice(0, MAX_RECENT));
}

export function removeRecentSearch(term: string): string[] {
  const normalized = normalize(term);
  return persist(
    readRecentSearches().filter(
      (item) => item.toLowerCase() !== normalized.toLowerCase(),
    ),
  );
}

export function clearRecentSearches(): string[] {
  return persist([]);
}
