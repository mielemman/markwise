import { cn } from "../../lib/cn";

export default function Card({
  children,
  className,
  style,
  hover = false,
  padding = "md",
  ...props
}) {
  const paddingClasses = {
    none: "p-0",
    sm: "p-4",
    md: "p-5",
    lg: "p-6",
  };

  return (
    <div
      style={style}
      className={cn(
        "overflow-hidden",
        "rounded-card",
        "border border-stone-200",
        "bg-white",
        hover && "transition-colors hover:border-stone-300",
        paddingClasses[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
