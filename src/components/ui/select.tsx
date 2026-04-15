import { cn } from "@/lib/utils";

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "flex h-11 w-full rounded-2xl border border-navy/10 bg-white px-4 text-sm text-ink outline-none transition focus:border-sage focus:ring-2 focus:ring-sage/20",
        className,
      )}
      {...props}
    />
  );
}
