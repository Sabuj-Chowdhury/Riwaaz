import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: number | string;
  hint?: string;
  href?: string;
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-widest text-body">{label}</p>
        {href ? (
          <ArrowUpRight className="size-4 text-body transition-colors group-hover:text-ink" aria-hidden="true" />
        ) : null}
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-body">{hint}</p> : null}
    </>
  );

  const className = cn(
    "group block rounded-xl border border-line bg-white p-4 transition-colors",
    href && "hover:border-ink/30 hover:bg-cream/40",
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
