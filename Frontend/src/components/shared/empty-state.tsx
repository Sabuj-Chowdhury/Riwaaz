import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-20 text-center", className)}>
      {icon ? <div className="mb-5 text-ink">{icon}</div> : null}
      <h2 className="text-2xl">{title}</h2>
      {description ? (
        <p className="mt-3 max-w-md text-sm leading-6 text-body">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
