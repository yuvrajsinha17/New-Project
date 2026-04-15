import { cn } from "@/lib/utils";

const styles = {
  success: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-700",
  danger: "bg-rose-100 text-rose-700",
  info: "bg-navy/10 text-navy",
};

export function Badge({
  tone = "info",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: keyof typeof styles;
}) {
  return (
    <span
      className={cn("inline-flex rounded-full px-3 py-1 text-xs font-semibold", styles[tone], className)}
      {...props}
    />
  );
}
