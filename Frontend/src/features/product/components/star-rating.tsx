import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRating({
  rating,
  className,
  label,
}: {
  rating: number;
  className?: string;
  label?: string;
}) {
  const rounded = Math.round(rating);

  return (
    <span
      role="img"
      aria-label={label ?? `${rating.toFixed(1)} out of 5 stars`}
      className={cn("inline-flex items-center gap-0.5 text-ink", className)}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden
          strokeWidth={1.5}
          className={cn(
            "size-4",
            value <= rounded ? "fill-current" : "fill-none text-body/70",
          )}
        />
      ))}
    </span>
  );
}
