import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-11 w-full rounded-2xl border border-navy/10 bg-white px-4 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-sage focus:ring-2 focus:ring-sage/20",
        className,
      )}
      {...props}
    />
  );
}
