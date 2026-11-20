import { cn } from "../../lib/cn";

const variants = {
  primary: "bg-info-subtle text-info-emphasis ring-info-line",
  success: "bg-success-subtle text-success-emphasis ring-success-line",
  warning: "bg-warning-subtle text-warning-emphasis ring-warning-line",
  danger: "bg-danger-subtle text-danger ring-danger-line",
  neutral: "bg-stone-100 text-stone-600 ring-stone-200",
};

export default function Badge({
  children,
  variant = "primary",
  className,
  ...props
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center",
        "rounded-control px-2 py-0.5",
        "text-[11px] font-medium ring-1 ring-inset",
        variants[variant] ?? variants.primary,
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
