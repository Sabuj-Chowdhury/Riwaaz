import { siteConfig } from "@/config/site";

export function DeveloperCredit({ className }: { className?: string }) {
  return (
    <span className={className}>
      Developed by{" "}
      <a
        href={siteConfig.developer.url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
      >
        {siteConfig.developer.name}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </span>
  );
}
