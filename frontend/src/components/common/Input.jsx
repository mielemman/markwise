import { cn } from "../../lib/cn";

export default function Input({ className, type = "text", ...props }) {
  return (
    <input
      type={type}
      className={cn(
        "h-9 w-full max-md:h-10",
        "rounded-control",
        "border border-stone-300",
        "bg-white",
        "px-3",
        "text-sm text-stone-900 max-md:text-base",
        "placeholder:text-stone-500",
        "transition-colors duration-120",
        "outline-none",
        "focus:border-primary focus:ring-2 focus:ring-primary/20",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-stone-50",
        className,
      )}
      {...props}
    />
  );
}
