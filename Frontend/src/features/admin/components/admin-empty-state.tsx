import Link from "next/link";
import { cn } from "@/lib/utils";

export function AdminEmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  className,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-white px-6 py-14 text-center",
        className,
      )}
    >
      <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-cream-deep text-lg text-ink">
        ◇
      </span>
      <h2 className="text-lg text-ink">{title}</h2>
      {description ? <p className="max-w-sm text-sm leading-6 text-body">{description}</p> : null}
      {actionHref && actionLabel ? (
        <Link
          href={actionHref}
          className="mt-2 inline-flex h-11 items-center justify-center rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          {actionLabel}
        </Link>
      ) : null}
      {onAction && actionLabel ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 inline-flex h-11 items-center justify-center rounded-lg bg-ink px-5 text-sm font-medium text-cream transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
