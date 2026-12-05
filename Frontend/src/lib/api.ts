const baseUrl = process.env.NEXT_PUBLIC_API_URL;

if (!baseUrl) {
  throw new Error(
    "NEXT_PUBLIC_API_URL is not set. Add it to .env.local for local development or to the Vercel project environment for deployment.",
  );
}

export const apiBaseUrl = baseUrl;
