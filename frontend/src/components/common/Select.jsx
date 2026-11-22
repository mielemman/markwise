import { cn } from "../../lib/cn";

export default function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "h-9 w-full max-md:h-10",
        "rounded-control",
        "border border-stone-300",
        "bg-white",
        "px-3",
        "text-sm text-stone-900 max-md:text-base",
        "outline-none",
        "transition-colors duration-120",
        "focus:border-primary focus:ring-2 focus:ring-primary/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
