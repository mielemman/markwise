import { cn } from "../../lib/cn";

/**
 * The one container for a page section: white, 1px border, 10px radius,
 * no shadow. Optional header row (title + description left, actions
 * right) over a divider. `flush` drops the body padding for tables,
 * lists and stat strips. One level only: never nest a Panel in a Panel.
 */
export default function Panel({
  title,
  description,
  actions,
  flush = false,
  as: Tag = "section",
  headingAs: Heading = "h2",
  className,
  bodyClassName,
  children,
  ...props
}) {
  const hasHeader = title || description || actions;
  return (
    <Tag
      className={cn(
        "overflow-hidden rounded-card border border-stone-200 bg-white",
        className,
      )}
      {...props}
    >
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-stone-200 px-4 py-3 md:px-5">
          <div className="min-w-0">
            {title && (
              <Heading className="type-card-title text-stone-900">
                {title}
              </Heading>
            )}
            {description && (
              <div className="mt-0.5 type-caption text-stone-600">
                {description}
              </div>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={cn(!flush && "p-4 md:p-5", bodyClassName)}>
        {children}
      </div>
    </Tag>
  );
}

/** Filters / search row directly above a table, inside the same Panel. */
export function PanelToolbar({ className, children }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-b border-stone-200 px-4 py-3 sm:flex-row sm:items-center md:px-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
