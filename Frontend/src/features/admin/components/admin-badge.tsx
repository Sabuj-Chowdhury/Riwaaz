import { cn } from "@/lib/utils";

type BadgeTone = "ink" | "soft" | "outline" | "muted";

const tones: Record<BadgeTone, string> = {
  ink: "border-transparent bg-ink text-cream",
  soft: "border-transparent bg-cream-deep text-ink",
  outline: "border-line bg-white text-ink",
  muted: "border-transparent bg-line/50 text-body",
};

export function AdminBadge({
  children,
  tone = "soft",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StockBadge({ status }: { status: "IN_STOCK" | "OUT_OF_STOCK" }) {
  return (
    <AdminBadge tone={status === "IN_STOCK" ? "outline" : "muted"}>
      {status === "IN_STOCK" ? "In stock" : "Out of stock"}
    </AdminBadge>
  );
}

export function StatusBadge({ status }: { status: "PUBLISHED" | "DRAFT" }) {
  return (
    <AdminBadge tone={status === "PUBLISHED" ? "ink" : "soft"}>
      {status === "PUBLISHED" ? "Published" : "Draft"}
    </AdminBadge>
  );
}

export function VisibilityBadge({ visible }: { visible: boolean }) {
  return (
    <AdminBadge tone={visible ? "outline" : "muted"}>
      {visible ? "Visible" : "Hidden"}
    </AdminBadge>
  );
}
