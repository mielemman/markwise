import { cn } from "../../lib/cn";
import Panel from "./Panel";

/**
 * A strip of figures in one flush Panel, split by hairline dividers.
 * Children are StatCards. Pass the column count for wide screens, e.g.
 * "lg:grid-cols-4"; an odd last cell spans the row on the two-column
 * phone layout.
 */
export function StatStrip({ className, children }) {
  return (
    <Panel flush>
      <div
        className={cn(
          "grid grid-cols-2 gap-px bg-stone-200",
          "[&>*:last-child:nth-child(odd)]:col-span-2 lg:[&>*:last-child:nth-child(odd)]:col-span-1",
          className,
        )}
      >
        {children}
      </div>
    </Panel>
  );
}

// Big figures: Inter semibold 24px with tabular numerals (not monospace).
export default function StatCard({ title, value, subtitle, className }) {
  return (
    <div className={cn("bg-white px-4 py-3.5 md:px-5", className)}>
      <p className="text-[13px] text-stone-600">{title}</p>

      <p className="mt-1 text-2xl font-semibold leading-8 tracking-[-0.01em] tabular-nums text-stone-900">
        {value}
      </p>

      {subtitle && <p className="mt-0.5 text-xs text-stone-600">{subtitle}</p>}
    </div>
  );
}
