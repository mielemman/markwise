import { cn } from "../../lib/cn";

export default function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "h-9 w-full max-md:h-10",
        "rounded-md",
        "border border-stone-200",
        "bg-white",
        "px-3",
        "text-xs text-stone-700 max-md:text-base",
        "outline-none",
        "transition-colors",
        "focus:border-primary/60 focus:ring-2 focus:ring-primary/15",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
