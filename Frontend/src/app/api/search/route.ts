import { getProductSearchResults } from "@/features/catalog/repository";

const MAX_QUERY_LENGTH = 80;

export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim();

  if (query.length > MAX_QUERY_LENGTH) {
    return Response.json(
      { error: "Search query is too long.", results: [] },
      { status: 400 },
    );
  }

  if (query.length < 2) {
    return Response.json({ results: [] });
  }

  try {
    const results = await getProductSearchResults(query, 8);
    return Response.json(
      { results },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Search is temporarily unavailable.", results: [] },
      { status: 500 },
    );
  }
}
