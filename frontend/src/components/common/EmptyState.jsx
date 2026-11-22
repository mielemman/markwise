import { cn } from "../../lib/cn";

/**
 * Empty state: a short heading, one line saying what to do, and at most
 * one action. Plain, left-aligned text; no icon, no frame.
 */
export default function EmptyState({ title, description, action, className }) {
  return (
    <div className={cn("py-8", className)}>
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
