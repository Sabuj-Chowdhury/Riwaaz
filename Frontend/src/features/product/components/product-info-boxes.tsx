"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

const defaultDelivery = "Delivery across Bangladesh within 3–5 working days.";
const defaultReturns =
  "Exchange within 3 days of purchase with the original bill. The piece must be unused.";

export function ProductInfoBoxes({
  deliveryInfo,
  returnPolicy,
  className,
}: {
  deliveryInfo?: string;
  returnPolicy?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setRevealed(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const boxes = [
    {
      key: "delivery",
      copy: deliveryInfo?.trim() || defaultDelivery,
      Icon: Truck,
      motion: "group-hover:translate-x-0.5",
    },
    {
      key: "returns",
      copy: returnPolicy?.trim() || defaultReturns,
      Icon: RotateCcw,
      motion: "group-hover:-rotate-12",
    },
  ];

  return (
    <div
      ref={containerRef}
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", className)}
    >
      {boxes.map(({ key, copy, Icon, motion }, index) => (
        <div
          key={key}
          className={cn(
            revealed
              ? "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500 motion-safe:ease-out"
              : "opacity-0",
          )}
          style={{ animationDelay: `${index * 90}ms` }}
        >
          <div className="group flex h-full min-h-40 flex-col items-center justify-center gap-3 rounded-sm border border-line bg-white p-7 text-center transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-ink/30 hover:shadow-sm motion-reduce:transform-none">
            <Icon
              aria-hidden
              className={cn(
                "size-8 shrink-0 text-ink transition-transform duration-300 ease-out motion-reduce:transform-none",
                motion,
              )}
              strokeWidth={1.25}
            />
            <p className="text-sm leading-relaxed text-ink">{copy}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
