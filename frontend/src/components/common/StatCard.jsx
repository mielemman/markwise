import { cn } from "../../lib/cn";

const accents = {
  neutral: "border-l-stone-200",
  primary: "border-l-primary",
  success: "border-l-success",
  warning: "border-l-warning",
  danger: "border-l-danger",
};

export default function StatCard({
  title,
  value,
  subtitle,
  color = "neutral",
  className,
}) {
  return (
    <div
      className={cn(
        "border-l-4",
        "px-4 py-3",
        accents[color] ?? accents.neutral,
        className,
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
        {title}
      </p>

      <p className="mt-1 text-2xl font-semibold leading-none text-stone-900">
        {value}
      </p>

      {subtitle && <p className="mt-1.5 text-xs text-stone-500">{subtitle}</p>}
    </div>
  );
}
