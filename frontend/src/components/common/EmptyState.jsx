import { cn } from "../../lib/cn";

/**
 * Empty state: a solid contained block (light fill, 1px border) with a
 * short heading, one explanatory line and at most one action. Plain,
 * left-aligned text; no icon.
 */
export default function EmptyState({ title, description, action, className }) {
  return (
    <div
      className={cn(
        "rounded-card border border-stone-200 bg-stone-50 px-5 py-6",
        className,
      )}
    >
      <h3 className="type-card-title text-stone-900">{title}</h3>

      {description && (
        <p className="mt-1 max-w-prose type-body text-stone-600">
          {description}
        </p>
      )}

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
