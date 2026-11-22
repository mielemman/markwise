import { Loader2 } from "lucide-react";
import { cn } from "../../lib/cn";

const variants = {
  primary:
    "bg-primary text-white font-semibold hover:bg-primary-hover",
  secondary:
    "border border-stone-300 bg-white text-stone-800 font-medium hover:bg-stone-50",
  ghost:
    "bg-transparent text-stone-600 font-medium hover:bg-stone-100 hover:text-stone-900",
  danger:
    "bg-danger text-white font-semibold hover:bg-danger-emphasis",
  warning:
    // -emphasis, not base: white on the base amber is only 3.2:1.
    "bg-warning-emphasis text-white font-semibold hover:bg-warning-strong",
};

// max-md:h-10 keeps every button a 40px tap target on phones without
// changing the desktop sizes (and survives a caller's own h-* override).
const sizes = {
  sm: "h-8 px-3 text-xs max-md:h-10",
  md: "h-9 px-3.5 text-[13px] max-md:h-10",
  lg: "h-10 px-5 text-sm",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  className,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5",
        "rounded-control",
        "transition-colors duration-120",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
