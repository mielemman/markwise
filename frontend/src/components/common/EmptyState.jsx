import { isValidElement } from "react";
import { cn } from "../../lib/cn";

/**
 * Empty state: icon, title, one-line explanation, optional primary action.
 * `icon` is a lucide icon component (e.g. icon={Users}) or a rendered
 * element. `bare` drops the dashed frame for use inside an existing card.
 */
export default function EmptyState({
  title,
  description,
  icon: Icon,
  action,
  tone = "neutral",
  bare = false,
  className,
}) {
  const tones = {
    neutral: "bg-stone-100 text-stone-500",
    primary: "bg-primary-subtle text-primary",
    success: "bg-success-subtle text-success",
  };

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 text-center",
        bare
          ? "py-10"
          : "rounded-card border border-dashed border-stone-300 bg-stone-50 py-14",
        className,
      )}
    >
      {Icon && (
        <div
          aria-hidden="true"
          className={cn(
            "mb-3 grid h-11 w-11 place-items-center rounded-full",
            tones[tone] ?? tones.neutral,
          )}
        >
          {isValidElement(Icon) || typeof Icon === "string" ? (
            Icon
          ) : (
            <Icon size={20} />
          )}
        </div>
      )}

      <h3 className="type-card-title text-stone-900">{title}</h3>

      {description && (
        <p className="mt-1 max-w-sm type-caption text-stone-500">
          {description}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
