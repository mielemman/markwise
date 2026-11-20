import { cn } from "../../lib/cn";

const dots = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  primary: "bg-primary",
  neutral: "bg-stone-400",
};

/**
 * Status as plain text with a small colored dot ("● Graded"). The label is
 * always shown, so color is never the only signal.
 */
export default function StatusDot({
  children,
  tone = "neutral",
  className,
  ...props
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-stone-700",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn("h-2 w-2 shrink-0 rounded-full", dots[tone] ?? dots.neutral)}
      />
      {children}
    </span>
  );
}
