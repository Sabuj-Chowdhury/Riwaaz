import { getHomepage } from "@/features/catalog/repository";

/**
 * Homepage data is read from the live API on each request so admin edits are
 * visible immediately. Phase 3 can add explicit revalidation once the content
 * update path calls `revalidateTag`.
 */
export async function getHomepageData() {
  return getHomepage();
}
