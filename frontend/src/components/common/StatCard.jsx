import { cn } from "../../lib/cn";

/**
 * One bordered strip of figures split by hairline dividers. Children are
 * StatCards. Pass the column count for wide screens, e.g. "lg:grid-cols-4";
 * an odd last cell spans the row on the two-column phone layout.
 */
export function StatStrip({ className, children }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-card border border-stone-200 bg-stone-200",
        "[&>*:last-child:nth-child(odd)]:col-span-2 lg:[&>*:last-child:nth-child(odd)]:col-span-1",
        className,
      )}
    >
      {children}
    </div>
  );
}

export default function StatCard({ title, value, subtitle, className }) {
  return (
    <div className={cn("bg-white px-4 py-3", className)}>
      <p className="text-[13px] text-stone-600">{title}</p>

      <p className="mt-1 type-num text-2xl font-semibold leading-tight text-stone-900">
        {value}
      </p>

      {subtitle && <p className="mt-1 text-xs text-stone-600">{subtitle}</p>}
    </div>
  );
}
