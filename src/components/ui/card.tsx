import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-[28px] border border-white/70 bg-white/90 p-6 shadow-panel", className)}
      {...props}
    />
  );
}
